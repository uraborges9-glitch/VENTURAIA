# Next.js

A modern Next.js 15 application built with TypeScript and Tailwind CSS.

## 🚀 Features

- **Next.js 15** - Latest version with improved performance and features
- **React 19** - Latest React version with enhanced capabilities
- **Tailwind CSS** - Utility-first CSS framework for rapid UI development

## 🛠️ Installation

1. Install dependencies:
  ```bash
  npm install
  # or
  yarn install
  ```

2. Start the development server:
  ```bash
  npm run dev
  # or
  yarn dev
  ```
3. Open [http://localhost:4028](http://localhost:4028) with your browser to see the result.

## 📁 Project Structure

```
nextjs/
├── public/             # Static assets
├── src/
│   ├── app/            # App router components
│   │   ├── layout.tsx  # Root layout component
│   │   └── page.tsx    # Main page component
│   ├── components/     # Reusable UI components
│   ├── styles/         # Global styles and Tailwind configuration
├── next.config.mjs     # Next.js configuration
├── package.json        # Project dependencies and scripts
├── postcss.config.js   # PostCSS configuration
└── tailwind.config.js  # Tailwind CSS configuration

```

## 🧩 Page Editing

You can start editing the page by modifying `src/app/page.tsx`. The page auto-updates as you edit the file.

## 🎨 Styling

This project uses Tailwind CSS for styling with the following features:
- Utility-first approach for rapid development
- Custom theme configuration
- Responsive design utilities
- PostCSS and Autoprefixer integration

## 📦 Available Scripts

- `npm run dev` - Start development server on port 4028
- `npm run build` - Build the application for production
- `npm run start` - Start the development server
- `npm run serve` - Start the production server
- `npm run lint` - Run ESLint to check code quality
- `npm run lint:fix` - Fix ESLint issues automatically
- `npm run format` - Format code with Prettier

## 📱 Deployment

Build the application for production:

  ```bash
  npm run build
  ```

## 📚 Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial

You can check out the [Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## 🙏 Acknowledgments

- Built with [Rocket.new](https://rocket.new)
- Powered by Next.js and React
- Styled with Tailwind CSS

Built with ❤️ on Rocket.new

---

## Motor Central de Identidade, Pagamentos Stripe e Integração ECR (Magazine Ventura)

### Variáveis de Ambiente (`.env`)
- `FACIAL_CPF_PROVIDER_URL` e `FACIAL_CPF_API_KEY` (adaptador aberto para Validra, CertiFace, Control iD ou gateway biométrico REST com prova de vida + CPF)
- `STRIPE_SECRET_KEY` e `STRIPE_WEBHOOK_SECRET` (gateway exclusivo para Pix QR Code e Cartão de Crédito)
- `MAGAZINE_VENTURA_ECR_URL`, `MAGAZINE_VENTURA_ECR_API_KEY` e `TERMINAL_WEBHOOK_DEFAULT_URL`

### Endpoints Implementados
- `POST /api/pagamentos/terminal/iniciar`: valida identidade facial + prova de vida + CPF (bloqueio obrigatório HTTP 403 se reprovado), sincroniza cadastro ECR na Magazine Ventura, aplica regras comerciais e regra anti-`666`, e cria `PaymentIntent` exclusivo no Stripe.
- `POST /api/webhooks/stripe`: escuta `payment_intent.succeeded`, sincroniza comprovação/contrato/vínculo fiscal no ECR da Magazine Ventura e dispara o webhook de liberação do produto no terminal conforme a modalidade (imediata após entrada no crediário/à vista/cartão, ou somente após a **2ª parcela** na `compra_programada`).
- `GET /api/pagamentos/terminal/status/:transacao_id`: consulta o status em tempo real da transação, parcelas e sinalização `liberar_produto`.
- `GET / POST /api/ventura/ecr/sincronizar`: leitura e gravação ECR direta de clientes, pedidos, contratos e vínculo fiscal.
