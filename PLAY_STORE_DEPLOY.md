# Guia de Publicação na Google Play Store — VenturIA (Magazine Ventura & Nossa Música)

A **VenturIA** é o motor central web/API em Next.js (`venturaai`). Para publicar na **Google Play Store**, o Google exige um arquivo `.aab` (*Android App Bundle*) assinado.

## Passo 1 — Subir o Servidor Central VenturIA
1. Extraia o projeto `venturaai` e execute:
   ```bash
   npm install
   npm run build
   ```
2. Aplique a migration SQL `supabase/migrations/20261128120000_ventura_terminal_stripe_ecr.sql` no seu banco Supabase.
3. Configure no `.env` de produção:
   - `OPENAI_API_KEY` (geração de letras de música e atendimento)
   - `MUREKA_API_KEY` (geração de música cantada e vídeo no Nossa Música)
   - `STRIPE_SECRET_KEY` e `STRIPE_WEBHOOK_SECRET` (Pix QR Code e Cartão no Magazine Ventura)
   - `FACIAL_CPF_PROVIDER_URL` e `FACIAL_CPF_API_KEY` (prova de vida facial + CPF)
   - `MAGAZINE_VENTURA_ECR_URL` e `MAGAZINE_VENTURA_ECR_API_KEY` (integração ECR direta)

## Passo 2 — Gerar o Pacote Android (`.aab`) para a Play Store
O arquivo `capacitor.config.ts` já está incluído na raiz do projeto. Na pasta do projeto, execute:
```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
```
Depois abra a pasta `android/` no **Android Studio**, vá em **Build > Generate Signed Bundle / APK > Android App Bundle (.aab)**, assine com sua Keystore e envie o `.aab` no **Google Play Console**.
