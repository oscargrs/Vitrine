package app.vitrine.pacotes

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageInfo
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.ContextCompat
import androidx.core.content.IntentCompat
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

private const val ACAO_RESULTADO = "app.vitrine.pacotes.RESULTADO_INSTALACAO"
private const val EXTRA_PACOTE = "app.vitrine.pacotes.PACOTE"

class ApkNaoEncontrado(caminho: String) :
  CodedException("O arquivo baixado não foi encontrado: $caminho")

/**
 * Ponte da Vitrine com o Android: lê a versão instalada de cada app, instala e atualiza
 * pelo PackageInstaller (o mesmo caminho das lojas) e avisa o JavaScript do resultado.
 *
 * Instalar por sessão, e não abrindo o APK no instalador, permite que o Android 12+ atualize
 * sem pedir confirmação os apps que a própria Vitrine instalou.
 */
class PacotesModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private var receptorResultado: BroadcastReceiver? = null
  private var receptorPacotes: BroadcastReceiver? = null

  override fun definition() = ModuleDefinition {
    Name("VitrinePacotes")

    Events("onInstalacao", "onPacoteMudou")

    OnCreate { registrarReceptores() }
    OnDestroy { removerReceptores() }

    /** Versão instalada de cada pacote (null quando não está instalado). */
    Function("versoes") { pacotes: List<String> ->
      pacotes.associateWith { info(it) }
    }

    /** Se o Android já deixa a Vitrine instalar apps ("fontes desconhecidas"). */
    Function("podeInstalar") {
      Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
        context.packageManager.canRequestPackageInstalls()
    }

    /** Abre a tela do Android para permitir que a Vitrine instale apps. */
    Function("pedirPermissaoInstalar") {
      val intent = Intent(
        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
        Uri.parse("package:${context.packageName}")
      )
      abrirTela(intent)
    }

    Function("abrir") { pacote: String ->
      val intent = context.packageManager.getLaunchIntentForPackage(pacote) ?: return@Function false
      abrirTela(intent)
      true
    }

    Function("desinstalar") { pacote: String ->
      abrirTela(Intent(Intent.ACTION_DELETE, Uri.parse("package:$pacote")))
    }

    /** Se a sessão de instalação ainda existe (some quando termina ou é cancelada). */
    Function("sessaoAtiva") { sessao: Int ->
      context.packageManager.packageInstaller.getSessionInfo(sessao) != null
    }

    /**
     * Instala o APK em `caminho` (arquivo local) e devolve o número da sessão. O resultado
     * chega depois pelo evento onInstalacao: confirmar, sucesso, cancelado ou erro.
     */
    AsyncFunction("instalar") { caminho: String, pacote: String ->
      val arquivo = File(Uri.parse(caminho).path ?: caminho)
      if (!arquivo.exists()) throw ApkNaoEncontrado(caminho)

      val instalador = context.packageManager.packageInstaller
      val parametros = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
        setAppPackageName(pacote)
        setSize(arquivo.length())
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
          // Atualiza sem perguntar quando a Vitrine foi quem instalou o app
          setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
          setOriginatingUri(Uri.fromFile(arquivo))
        }
      }
      val sessao = instalador.createSession(parametros)
      try {
        instalador.openSession(sessao).use { s ->
          arquivo.inputStream().use { entrada ->
            s.openWrite("app.apk", 0, arquivo.length()).use { saida ->
              entrada.copyTo(saida, 1 shl 16)
              s.fsync(saida)
            }
          }
          val resultado = Intent(ACAO_RESULTADO)
            .setPackage(context.packageName)
            .putExtra(EXTRA_PACOTE, pacote)
          var flags = PendingIntent.FLAG_UPDATE_CURRENT
          // O sistema preenche o resultado no Intent, então ele precisa ser mutável
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) flags = flags or PendingIntent.FLAG_MUTABLE
          val aviso = PendingIntent.getBroadcast(context, sessao, resultado, flags)
          s.commit(aviso.intentSender)
        }
      } catch (e: Throwable) {
        runCatching { instalador.abandonSession(sessao) }
        throw e
      }
      sessao
    }
  }

  private fun info(pacote: String): Map<String, Any?>? {
    val pm = context.packageManager
    val p: PackageInfo = try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        pm.getPackageInfo(pacote, PackageManager.PackageInfoFlags.of(0))
      } else {
        @Suppress("DEPRECATION")
        pm.getPackageInfo(pacote, 0)
      }
    } catch (_: PackageManager.NameNotFoundException) {
      return null
    }
    val codigo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      p.longVersionCode.toDouble()
    } else {
      @Suppress("DEPRECATION")
      p.versionCode.toDouble()
    }
    val instaladoPor = runCatching {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        pm.getInstallSourceInfo(pacote).installingPackageName
      } else {
        @Suppress("DEPRECATION")
        pm.getInstallerPackageName(pacote)
      }
    }.getOrNull()
    return mapOf(
      "versao" to (p.versionName ?: ""),
      "codigo" to codigo,
      "instaladoEm" to p.firstInstallTime.toDouble(),
      "atualizadoEm" to p.lastUpdateTime.toDouble(),
      "pelaVitrine" to (instaladoPor == context.packageName)
    )
  }

  private fun abrirTela(intent: Intent) {
    val atividade = appContext.currentActivity
    if (atividade != null) {
      atividade.startActivity(intent)
    } else {
      context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
  }

  private fun registrarReceptores() {
    val ctx = appContext.reactContext ?: return

    receptorResultado = object : BroadcastReceiver() {
      override fun onReceive(c: Context, intent: Intent) {
        val pacote = intent.getStringExtra(EXTRA_PACOTE) ?: ""
        val sessao = intent.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, -1)
        val status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)
        val mensagem = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE)
        val estado = when (status) {
          PackageInstaller.STATUS_PENDING_USER_ACTION -> {
            // Primeira instalação (ou app instalado por fora): o Android pede confirmação
            val confirmar = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_INTENT, Intent::class.java)
            if (confirmar != null) runCatching { abrirTela(confirmar) }
            "confirmar"
          }
          PackageInstaller.STATUS_SUCCESS -> "sucesso"
          PackageInstaller.STATUS_FAILURE_ABORTED -> "cancelado"
          else -> "erro"
        }
        sendEvent(
          "onInstalacao",
          mapOf(
            "pacote" to pacote,
            "sessao" to sessao,
            "estado" to estado,
            "codigo" to status,
            "mensagem" to mensagem
          )
        )
      }
    }
    ContextCompat.registerReceiver(
      ctx,
      receptorResultado,
      IntentFilter(ACAO_RESULTADO),
      ContextCompat.RECEIVER_NOT_EXPORTED
    )

    // Instalado, atualizado ou removido por qualquer caminho (inclusive fora da Vitrine)
    receptorPacotes = object : BroadcastReceiver() {
      override fun onReceive(c: Context, intent: Intent) {
        val pacote = intent.data?.schemeSpecificPart ?: return
        sendEvent("onPacoteMudou", mapOf("pacote" to pacote, "acao" to (intent.action ?: "")))
      }
    }
    val filtro = IntentFilter().apply {
      addAction(Intent.ACTION_PACKAGE_ADDED)
      addAction(Intent.ACTION_PACKAGE_REPLACED)
      addAction(Intent.ACTION_PACKAGE_REMOVED)
      addDataScheme("package")
    }
    ContextCompat.registerReceiver(ctx, receptorPacotes, filtro, ContextCompat.RECEIVER_EXPORTED)
  }

  private fun removerReceptores() {
    val ctx = appContext.reactContext ?: return
    receptorResultado?.let { runCatching { ctx.unregisterReceiver(it) } }
    receptorPacotes?.let { runCatching { ctx.unregisterReceiver(it) } }
    receptorResultado = null
    receptorPacotes = null
  }
}
