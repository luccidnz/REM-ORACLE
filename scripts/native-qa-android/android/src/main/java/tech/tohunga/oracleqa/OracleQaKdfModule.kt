package tech.tohunga.oracleqa

import android.os.Looper
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

// Included only in the isolated QA build. No storage, network or user inputs.
class OracleQaKdfModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("OracleQaKdf")
    AsyncFunction("derive") { phrase: String, encodedSalt: String, iterations: Int ->
      check(Looper.myLooper() != Looper.getMainLooper())
      require(phrase == "fictional QA passphrase only" || phrase == "fictional incorrect passphrase")
      val salt = Base64.decode(encodedSalt, Base64.NO_WRAP)
      require(salt.size == 16 && iterations == 600_000)
      val password = phrase.toCharArray()
      val spec = PBEKeySpec(password, salt, iterations, 256)
      try {
        val key = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
        try {
          Base64.encodeToString(key, Base64.NO_WRAP)
        } finally {
          key.fill(0)
        }
      } finally {
        spec.clearPassword()
        password.fill(0.toChar())
      }
    }
  }
}
