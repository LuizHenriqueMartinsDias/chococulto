# 🍫 Chococulto

Sorteio de **amigo oculto de chocolate** dos ex-alunos do **Planeta EASY** 🎄, que roda inteiro no navegador e fica hospedado no GitHub Pages.

## Como usar

**Quem organiza**
1. Abre o site e coloca o nome do evento e os participantes. Data, valor sugerido e restrições (pares que não podem se tirar, ex.: `Ana - Bruno`) são opcionais.
2. Confere os PINs de 4 dígitos. O site gera códigos aleatórios, mas dá para trocar por algo que a pessoa já sabe, como dia e mês do aniversário (`1503`).
3. Clica em **Sortear**, manda **um único link no grupo** e manda o PIN de cada pessoa no privado. Quem já sabe o próprio PIN não precisa receber nada.

**Quem participa**
1. Abre o link do grupo e toca no próprio nome.
2. Digita o PIN, desembrulha o chocolate 🍫 e descobre quem tirou.

## Como funciona

- O sorteio forma uma **roda única** (A → B → C → … → A): ninguém tira a si mesmo e ninguém fica em "troca de par".
- Tudo vai **dentro do link do grupo** (depois do `#`). Não existe servidor nem banco de dados: nenhum nome sai do navegador.
- Os nomes aparecem no link, mas quem cada um tirou fica trancado com o PIN da pessoa (AES-GCM com chave derivada por PBKDF2). PIN errado não abre nada, e depois de 3 erros o site faz esperar alguns segundos.
- A tela de quem organiza não mostra quem tirou quem. O sorteio e os PINs ficam salvos no `localStorage` para dar para voltar depois (por exemplo, se alguém esquecer o PIN).

> Um PIN de 4 dígitos evita espiadas, mas não é segurança de banco: alguém com conhecimento técnico poderia testar os 10 mil PINs possíveis, e quem organiza conhece todos os PINs. Para um amigo oculto entre amigos, é o suficiente.

## Rodar localmente

É só HTML, CSS e JS puros. Abra o `index.html` no navegador ou rode:

```bash
python3 -m http.server 8000
```

e acesse <http://localhost:8000>.
