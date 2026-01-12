# 🍏 Eva's Second Brain - Sprint 6

> 💡 _A lighthouse for developers, scientists & researchers — small tools that make the everyday a little brighter._

💖 **Welcome!** This is my main public repository: a growing collection of examples and functions to help with your day-to-day work as a **developer**, **scientist**, or **researcher**.

# <span style="color:FF2F92">This tool (code) join ideias to solve some datasets that we need to organize to use</span>

> [!note]
> Espace to notes or attention


> [!tip]
> Espace to notes or attention

# Second Brain — Sprint 6

Sprint 6 builds on Sprint 5 and adds **Document Detail + Knowledge Management**.

The project now supports upload, extraction, PostgreSQL/pgvector storage, semantic search, Ask My Brain, Cytoscape.js graph navigation, and document-level human curation.

## What is new in Sprint 6

1. Dedicated document detail page: `/documents/[id]`
2. Manual curation of document metadata:
   - area
   - subject
   - source
   - keywords/tags
   - summary
3. Document knowledge profile:
   - status
   - SHA-256
   - language
   - file type
   - word count
   - page count
   - timestamps
4. Chunk inspection
5. Entity inspection
6. Related documents panel
7. Extracted text preview/full text
8. Basic version history using `document_versions`
9. New backend endpoints:
   - `PATCH /api/documents/{document_id}`
   - `GET /api/documents/{document_id}/chunks`
   - `GET /api/documents/{document_id}/related`
   - `GET /api/documents/{document_id}/versions`
10. Dashboard document cards now link to document details

## Stack

- Backend: FastAPI
- Database: PostgreSQL + pgvector
- ORM: SQLAlchemy
- Frontend: Next.js + React
- Graph: Cytoscape.js
- Embeddings: local deterministic embeddings by default, optional OpenAI mode

## Run database

From the project root:

```bash
cd ˜/second-brain-sprint6
docker compose up -d db
```

If the previous Sprint 4/5 container is already running, you may reuse it:

```bash
docker ps --filter "name=second-brain-postgres"
```

## Run backend

```bash
cd backend
cp .env.example .env
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Open:

```text
http://127.0.0.1:8000/docs
```

Health check:

```text
http://127.0.0.1:8000/health
```

Expected:

```json
{
  "status": "ok",
  "app": "Second Brain API",
  "database": "postgresql+pgvector"
}
```

## Run frontend

```bash
cd frontend
npm install
npm run dev -- -p 3000
```

Open:

```text
Dashboard:   http://localhost:3000
Brain Graph: http://localhost:3000/brain
```

## Sprint 6 test checklist

1. Start PostgreSQL with Docker — APPROVED when healthy
2. Start backend — APPROVED when `/health` works
3. Start frontend — APPROVED when dashboard loads
4. Upload TXT/MD/PDF — APPROVED when status becomes `processed`
5. Open document card — APPROVED when `/documents/[id]` loads
6. Edit area, subject, source or keywords — APPROVED when saved
7. Reopen document — APPROVED when curated values persist
8. Check chunks — APPROVED when chunk cards appear
9. Check entities — APPROVED when entity chips appear
10. Check related documents — APPROVED when related list appears after multiple uploads
11. Check extracted text — APPROVED when preview/full text works
12. Check version history — APPROVED when upload and curation events appear
13. Open `/brain` — APPROVED when graph still works
14. Search and Ask My Brain — APPROVED when semantic responses still work

## Important notes

- Existing Sprint 5 databases will receive the new `document_versions` table automatically through SQLAlchemy `create_all`.
- Existing documents may not have historical version records until they are edited, reprocessed or newly uploaded in Sprint 6.
- This is still a prototype-level persistence approach. A future production sprint should add Alembic migrations.

## Recommended next sprint

Sprint 7 should improve RAG quality and citations:

1. Better Ask My Brain prompt layer
2. Citation snippets with document links
3. “Answer only from my knowledge” mode
4. Suggested connections
5. Outdated knowledge detection
6. Optional OpenAI embeddings and LLM response mode


## COMMIT INSTRUCTIONS - GITHUB

Sim. Como você **ainda não commitou**, é fácil refazer com segurança. Vamos zerar apenas a preparação do Git, sem apagar o projeto, banco, frontend ou backend.

A forma mais eficiente é: **remover o `.git` local da Sprint 6 e iniciar o versionamento de novo**, com `.gitignore` correto.

# 1. Entre na pasta correta

```bash
cd /Users/mariaevalazarin/projects/class_project/second-brain-sprint6
pwd
```

Confirme que está em:

```text
/Users/mariaevalazarin/projects/class_project/second-brain-sprint6
```

## 2. Zere a preparação anterior do Git

Como você não commitou ainda, pode fazer:

```bash
rm -rf .git
```

Isso **não apaga o projeto**. Só remove o histórico/preparação local do Git nessa pasta.

## 3. Crie um `.gitignore` limpo

```bash
cat > .gitignore <<'EOF'
# Python
.venv/
venv/
__pycache__/
*.pyc
*.pyo
*.pyd
.pytest_cache/
.mypy_cache/
.ruff_cache/

# Environment
.env
.env.local
.env.*.local

# Node / Next.js
node_modules/
.next/
out/
dist/
build/
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
package-lock.json

# Storage / uploaded/extracted files
storage/uploads/*
storage/extracted/*
storage/processed/*
backend/uploads/
backend/storage/uploads/
backend/storage/extracted/

# Keep folder structure
!storage/.gitkeep
!storage/uploads/.gitkeep
!storage/extracted/.gitkeep

# Database / local data
*.db
*.sqlite
*.sqlite3
postgres-data/
pgdata/

# OS / IDE
.DS_Store
.vscode/
.idea/

# Logs
*.log
logs/
EOF
```

Observação: deixei `package-lock.json` ignorado para evitar variações locais. Se você quiser versionar o lockfile depois, podemos remover essa linha.

## 4. Garanta os `.gitkeep`

```bash
mkdir -p storage/uploads storage/extracted storage/processed
touch storage/.gitkeep storage/uploads/.gitkeep storage/extracted/.gitkeep
```

## 5. Inicialize o Git novamente

```bash
git init
git branch -M main
```

## 6. Confira o que será considerado

Antes de adicionar, rode:

```bash
git status --short
```

Não deve aparecer:

```text
node_modules/
.venv/
.env
.next/
storage/uploads/arquivos reais
storage/extracted/arquivos reais
```

## 7. Adicione os arquivos corretos

```bash
git add .
```

Agora confira o que entrou no stage:

```bash
git status --short
```

E rode este filtro de segurança:

```bash
git diff --cached --name-only | grep -E 'node_modules|\.venv|\.env$|\.next|storage/uploads|storage/extracted|storage/processed|__pycache__' || echo "OK: nenhum arquivo proibido no commit"
```

O ideal é aparecer:

```text
OK: nenhum arquivo proibido no commit
```

## 8. Faça o commit

Commit normal:

```bash
git commit -m "Add Second Brain Sprint 6 document detail and knowledge management"
```

Ou com data passada, por exemplo `2026-01-12 10:00 -0300`:

```bash
COMMIT_DATE="2026-01-12T10:00:00-0300"

GIT_AUTHOR_DATE="$COMMIT_DATE" \
GIT_COMMITTER_DATE="$COMMIT_DATE" \
git commit -m "Add Second Brain Sprint 6 document detail and knowledge management" --date "$COMMIT_DATE"
```

Depois confira:

```bash
git log --pretty=fuller -1
```

## 9. Conecte ao GitHub

Crie o repositório vazio no GitHub, por exemplo:

```text
second-brain-sprint6
```

Depois:

```bash
git remote add origin https://github.com/mariaevamitlazarin/second-brain-sprint6.git
```

Se o remoto já existir:

```bash
git remote set-url origin https://github.com/mariaevamitlazarin/second-brain-sprint6.git
```

## 10. Faça o push

```bash
git push -u origin main
```

Com esse processo, você refaz o preparo do commit de forma limpa e evita subir `node_modules`, `.venv`, `.env`, uploads, extrações e arquivos locais.
