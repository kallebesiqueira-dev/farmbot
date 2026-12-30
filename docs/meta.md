# Ligar o botão "Conectar WhatsApp"

Quem faz isto é o dono do Farmbot, uma vez só. As farmácias não passam por aqui.

1. **Aplicativo.** Em [developers.facebook.com](https://developers.facebook.com/apps), crie um aplicativo com o caso de uso WhatsApp. O ID e a chave secreta vão em `META_APP_ID` e `META_APP_SECRET`.
2. **Empresa verificada.** No mesmo painel, abra *Tech Provider onboarding* e verifique a empresa.
3. **Botão.** No *Embedded Signup Builder*, crie a configuração v4 com WhatsApp Cloud API e o cadastro de usuários do WhatsApp Business. O ID dela vai em `META_CONFIG_ID`.
4. **Domínio.** Em *Facebook Login for Business*, permita o endereço do site e ligue o login com o SDK de JavaScript.
5. **Avisos.** Em *WhatsApp > Configuration*, use `https://SEU-SITE/api/whatsapp/webhook` e um texto seu, o mesmo de `META_VERIFY_TOKEN`. Assine `messages`, `smb_message_echoes` e `account_update`.
6. **Análise.** Peça acesso avançado a `whatsapp_business_messaging` e `whatsapp_business_management`. Até a aprovação, só funciona com contas de teste do próprio aplicativo.

Cada farmácia coloca a forma de pagamento dela na Meta, porque é a Meta que cobra as mensagens.

Fontes: [Become a Tech Provider](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/get-started-for-tech-providers) e [Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users/).
