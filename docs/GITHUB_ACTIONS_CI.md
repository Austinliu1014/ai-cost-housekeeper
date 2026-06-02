# GitHub Actions CI

GitHub 需要 token 具备 `workflow` scope 才允许通过命令行创建或更新 `.github/workflows/*.yml`。

如果你已经给 GitHub CLI 授权了 `workflow` scope，可以创建：

```text
.github/workflows/ci.yml
```

内容如下：

```yaml
name: CI

on:
  pull_request:
  push:
    branches:
      - main

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Install dependencies
        run: npm install

      - name: Generate Prisma client
        run: npm run db:generate

      - name: Typecheck
        run: npm run lint

      - name: Build
        run: npm run build
```

授权方式：

```bash
gh auth refresh -s workflow
```
