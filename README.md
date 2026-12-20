# Trilha de idiomas

App de estudos de idiomas com trilha pelos níveis do **HSK 3.0** (mandarim), adaptável a outros idiomas e exames (IELTS/TOEFL, DELE, JLPT ou qualquer pacote que você criar).

- Plano de estudos até a data da prova (palavras novas por dia, linha do tempo por nível, fase de simulados)
- Flashcards com repetição espaçada (SM-2)
- Exercícios de vocabulário, gramática, leitura, escrita, compreensão auditiva e pronúncia (tons + reconhecimento de fala)
- Metas diárias, sequência de dias, atividades práticas e lembretes (no app, notificação e agenda `.ics`)
- Painel de progresso
- **Dados salvos** no navegador e, com login (Google ou link por e-mail), **na nuvem (Firebase)**, sincronizados entre aparelhos
- PWA: instala na tela inicial e abre offline

---

## Estrutura

```
trilha-idiomas/
├─ index.html                 # estrutura das telas
├─ src/
│  ├─ main.js                 # navegação, eventos e inicialização
│  ├─ store.js                # estado + localStorage
│  ├─ sync.js                 # login e sincronização com Firebase
│  ├─ srs.js                  # repetição espaçada
│  ├─ goals.js                # metas, sequência e plano semanal
│  ├─ exercises.js            # gerador de exercícios
│  ├─ speech.js               # voz e reconhecimento de fala
│  ├─ reminders.js            # lembretes e arquivo .ics
│  ├─ ui.js, utils.js, app.js
│  ├─ views/                  # uma tela por arquivo (hoje, trilha, plano, cartoes, praticar, progresso, ajustes)
│  ├─ content/                # conteúdo dos idiomas em JSON (zh, en, es, ja)
│  └─ styles/main.css
├─ public/                    # manifest, service worker e ícones (PWA)
├─ firebase/firestore.rules   # regras de segurança do banco
└─ .github/workflows/deploy.yml  # build e publicação automática no GitHub Pages
```

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 18 ou mais recente.

```bash
npm install
npm run dev
```

Abra o endereço mostrado no terminal (normalmente http://localhost:5173). Sem configurar o Firebase, o app funciona e salva só no navegador.

---

## Colocar no ar (GitHub Pages + Firebase)

### 1. Criar o repositório no GitHub

Crie um repositório (por exemplo `trilha-idiomas`) e envie os arquivos pelo terminal, a partir desta pasta:

```bash
git init
git add .
git commit -m "Trilha de idiomas"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/trilha-idiomas.git
git push -u origin main
```

> Use o Git em vez de arrastar os arquivos no site do GitHub: a pasta `.github` (com o deploy automático) fica oculta e costuma ficar de fora no envio pelo navegador.

### 2. Ativar o GitHub Pages

No repositório: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

O site fica em `https://SEU-USUARIO.github.io/trilha-idiomas/`. Cada `git push` na branch `main` publica de novo (acompanhe em **Actions**).

Até aqui o app já funciona, salvando no navegador de cada aparelho. Para guardar na nuvem, siga os passos 3 a 5.

### 3. Criar o projeto no Firebase (gratuito)

1. Acesse [console.firebase.google.com](https://console.firebase.google.com) e clique em **Criar projeto**. O Google Analytics é opcional, pode desativar. O plano gratuito (Spark) basta.
2. **Banco:** menu **Firestore Database → Criar banco de dados**. Escolha a região `southamerica-east1 (São Paulo)` e o **modo de produção**.
3. **Regras de segurança:** ainda no Firestore, abra a aba **Regras**, apague o conteúdo, cole o arquivo `firebase/firestore.rules` e clique em **Publicar**.
4. **Login:** menu **Authentication → Vamos começar → Método de login**:
   - **E-mail/senha:** ative e marque também **Link do e-mail (login sem senha)**.
   - **Google:** ative e escolha seu e-mail de suporte.
5. **Domínio do site:** em **Authentication → Configurações → Domínios autorizados**, adicione `SEU-USUARIO.github.io`. O `localhost` já vem na lista.
6. **Chaves do app:** em **Configurações do projeto** (engrenagem) → **Seus apps** → ícone **`</>`** (Web), registre o app com qualquer apelido (não marque Firebase Hosting). Copie os valores `apiKey`, `authDomain`, `projectId` e `appId` que aparecem no código.

### 4. Cadastrar as chaves no GitHub

No repositório: **Settings → Secrets and variables → Actions → New repository secret**. Crie os quatro:

| Nome | Valor |
|---|---|
| `VITE_FIREBASE_API_KEY` | `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` (ex.: `trilha-idiomas.firebaseapp.com`) |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_APP_ID` | `appId` |

Depois rode o deploy de novo: **Actions → Deploy no GitHub Pages → Run workflow** (ou faça um novo `git push`).

> Essas chaves do Firebase Web são públicas por natureza, pois vão junto do site. Quem protege os dados são as regras do `firestore.rules`: cada pessoa só lê e grava o próprio documento. Nunca coloque no app uma chave de **conta de serviço** (arquivo JSON de administrador).

Para testar no computador, copie `.env.example` para `.env.local` e preencha os mesmos valores.

### 5. Entrar no app

Abra o site → **Ajustes → Conta e sincronização** e escolha uma das formas:
- **Entrar com Google:** é o jeito mais rápido.
- **Link por e-mail:** digite o e-mail e abra o link recebido (confira o spam). Se abrir o link em outro aparelho, o app pede o e-mail de novo para concluir.

O progresso que já estava no navegador sobe para a nuvem. Nos outros aparelhos, basta entrar com a mesma conta.

---

## Como os dados são salvos

- **Sempre:** no `localStorage` do navegador (funciona offline).
- **Com login:** um documento por pessoa no Firestore, em `users/{uid}`, com o progresso inteiro em JSON e a data da última alteração. Cada alteração é enviada cerca de 1,5 s depois. Ao abrir o app ou voltar para a aba, ele compara as datas e fica com a versão mais recente.
- **Backup manual:** em Ajustes → Baixar backup / Restaurar de arquivo.

O plano gratuito do Firebase cobre com folga o uso pessoal: cada sessão de estudo faz poucas leituras e gravações.

## Adicionar idiomas ou a lista completa do HSK

- **Pela interface:** Ajustes → Baixar modelo → edite o JSON → Importar pacote. Para substituir o mandarim (por exemplo, com as listas oficiais completas), use `"id": "zh"` e os mesmos ids de nível (`hsk1` … `hsk79`).
- **No código:** crie `src/content/xx.json` no mesmo formato e registre-o em `src/content/index.js` (`BUILTIN`).

Formato de cada palavra: `{ "l": "hsk1", "w": "你好", "r": "nǐ hǎo", "m": "olá", "ex": "frase de exemplo", "exm": "tradução" }`.

As metas de vocabulário por nível são aproximadas (padrão HSK de 2021). Confira o syllabus oficial do CTI para a sua data de prova.

## Observações

- **Voz:** usa as vozes instaladas no aparelho. Se não houver voz em chinês, instale-a nas configurações de idioma do sistema.
- **Reconhecimento de fala:** funciona no Chrome, Edge e Safari, e pede permissão do microfone.
- **Lembretes com o app fechado:** use o arquivo `.ics`. Um site estático não consegue enviar notificações sozinho com o app fechado.
