# INTEGER LAB — onde os números ganham vida!

Primeira versão de um laboratório interativo de aprendizagem de números inteiros. Este projeto é estático: abre no navegador, não exige instalação de dependências e pode ser publicado gratuitamente pelo GitHub Pages.

## Estrutura do projeto

```text
integer-lab/
├── index.html
├── README.md
├── assets/
│   ├── app.js
│   ├── cidade-inteiros.webp
│   ├── icon.svg
│   └── styles.css
└── fonts/
    ├── inter-latin-wght-normal.woff2
    └── space-grotesk-latin-wght-normal.woff2
```

## Abrir e editar no VS Code

1. Baixe e descompacte o pacote do INTEGER LAB.
2. No VS Code, escolha **Arquivo → Abrir Pasta…** e selecione a pasta `integer-lab`.
3. Abra `index.html` para conferir a página. Para visualizar enquanto edita, instale a extensão **Live Server**, clique com o botão direito em `index.html` e escolha **Open with Live Server**.
4. Edite `index.html` (conteúdo), `assets/styles.css` (aparência) ou `assets/app.js` (comportamentos). Mantenha a pasta `assets` e `fonts` junto de `index.html`.
5. Para atualizar um repositório GitHub já publicado, envie a nova versão destes arquivos e confirme a substituição dos arquivos com o mesmo nome. Depois, faça **Commit changes**; o GitHub Pages publica a atualização automaticamente.

## Publicar com GitHub Pages

### Pelo site do GitHub

1. Entre em [github.com](https://github.com/) e crie um repositório novo, por exemplo `integer-lab`. Para manter o site sem custos, escolha um repositório público.
2. Na pasta do projeto, selecione **todo o conteúdo que está dentro de `integer-lab`** — incluindo `index.html`, `assets` e `fonts` — e envie esses itens para a página inicial do repositório com **Add file → Upload files**. O `index.html` precisa ficar na raiz do repositório.
3. Confirme em **Commit changes**.
4. No repositório, abra **Settings → Pages**. Em **Build and deployment**, selecione **Deploy from a branch**; escolha a branch `main` e a pasta `/(root)`; clique em **Save**.
5. Aguarde a publicação indicada pelo GitHub Pages na página **Settings → Pages**. O endereço será mostrado ali, normalmente no formato `https://SEU-USUARIO.github.io/integer-lab/`.

### Pelo terminal integrado do VS Code (opcional)

Crie primeiro um repositório vazio no GitHub. Abra o terminal na pasta `integer-lab` e execute, substituindo a URL pela do seu repositório:

```bash
git init
git add .
git commit -m "Publica a primeira versão do INTEGER LAB"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/integer-lab.git
git push -u origin main
```

Depois, ative **Settings → Pages → Deploy from a branch → main → /(root) → Save**.

## O que já funciona

- Cidade dos inteiros com cenários de elevador, saldo, montanha e temperatura.
- Módulo 2 com reta numérica responsiva, arraste, teclado, saltos e operação animada passo a passo, com velocidade, avanço, retorno e reinício.
- Ilustração original e divertida da Cidade dos Inteiros, otimizada para carregar no site.
- Máquina das operações com explicação matemática contextual.
- Exploração de padrões de multiplicação e conferência da divisão pela multiplicação inversa.
- Simulador de saldo fictício, arena de desafios e fábrica local de situações-problema.
- Módulo 1 com conjuntos naturais e inteiros, sinais e zero, opostos, comparação, módulo e distância entre números.
- Experimentos contextualizados de temperatura, altitude/profundidade, saldo, andares, pontuação e variação de nível.
- XP e medalhas guardados somente no armazenamento local do navegador.
- Layout responsivo, navegação por teclado, foco visível, textos alternativos e respeito à preferência por menos animações.

## Limites desta versão

É um protótipo educacional estático, sem contas de estudante, banco de dados, sincronização entre aparelhos ou inteligência artificial conectada. O saldo é fictício. O XP fica apenas neste navegador e pode ser apagado ao limpar os dados do site. A fábrica seleciona situações de um conjunto local; ela não envia informações para um servidor.

## Créditos tipográficos

Space Grotesk e Inter estão incluídas localmente em `fonts/` para que a interface não dependa de fontes hospedadas em terceiros.
