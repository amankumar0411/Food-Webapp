# Verified TLS to the Aiven database

By default the app connects with `sslMode=REQUIRED`: the connection is encrypted, but the server's
certificate is not checked, so someone who can intercept traffic between the app and Aiven could
impersonate the database. `VERIFY_CA` closes that gap.

## Steps

1. In the Aiven console open your MySQL service → **Overview** → download the **CA certificate**
   and save it as `backend/FoodApp/ca.pem`. It is a public certificate, so it is safe to commit.
2. Redeploy. The `Dockerfile` imports `ca.pem` into `/app/truststore/truststore.jks`
   (the `changeit` password protects a public-certificate truststore, not a secret).
3. Set this environment variable on your host (e.g. Render) and redeploy:

   ```
   DB_URL_PARAMS=sslMode=VERIFY_CA&trustCertificateKeyStoreUrl=file:/app/truststore/truststore.jks&trustCertificateKeyStorePassword=changeit
   ```

4. Check the startup log: the app should connect normally. A `PKIX path building failed` error means
   the CA in the truststore does not match the one Aiven presents (re-download `ca.pem`).

To roll back, delete `DB_URL_PARAMS`; the default (`sslMode=REQUIRED`) is used.

## Running locally without Docker

```bash
keytool -importcert -noprompt -trustcacerts -alias aiven-ca -file ca.pem \
  -keystore truststore.jks -storepass changeit
export DB_URL_PARAMS="sslMode=VERIFY_CA&trustCertificateKeyStoreUrl=file:$(pwd)/truststore.jks&trustCertificateKeyStorePassword=changeit"
```
