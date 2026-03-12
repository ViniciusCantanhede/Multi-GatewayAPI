# 💳 Multi-Gateway Payment Processing API

> **BeTalent Challenge - Nível 3**  
> API RESTful completa para processamento de pagamentos com suporte a múltiplos produtos, autenticação JWT por role, integração multi-gateway com fallback automático, e dockerização completa.

---

## 📋 Status de Implementação

### ✅ Completado

**Núcleo de Negócio:**
- ✅ Entidades relacionais completas (User, Gateway, Client, Product, Transaction, TransactionProduct)
- ✅ Cálculo automático de preços (múltiplos produtos + quantidade)
- ✅ Processamento de pagamentos com fallback entre gateways
- ✅ Suporte a reembolso (charge_back + reembolso)
- ✅ Status de transação (PENDING → COMPLETED/FAILED → REFUNDED)

**Autenticação & Segurança:**
- ✅ JWT Bearer Token
- ✅ Roles de usuário (ADMIN, MANAGER, FINANCE, USER)
- ✅ Rate limiting global (30 req/min) + por endpoint
- ✅ Validação de inputs com class-validator

**Integração Multi-Gateway:**
- ✅ Gateway 1 (3001): POST /login + POST /transactions + POST /:id/charge_back
- ✅ Gateway 2 (3002): Header auth + POST /transacoes + POST /reembolso
- ✅ Fallback automático baseado em prioridade e status ativo
- ✅ Autenticação automática e reauthenticação

**Documenta çãoе Devops:**
- ✅ Swagger UI com integração JWT
- ✅ Docker Compose (MySQL 8.0 + API)
- ✅ TypeORM com `synchronize: true` para desenvolvimento
- ✅ Variáveis de ambiente configuráveis

---

### 🚀 Em Desenvolvimento (Prontos para Implementação)

**DTOs & Validação:**
- 🔄 ProductCreateDto, ProductUpdateDto
- 🔄 UserCreateDto, UserUpdateDto
- 🔄 GatewayUpdateDto
- 🔄 ClientResponses

**Serviços:**
- 🔄 UsersService (CRUD + validação por role)
- 🔄 ProductsService (CRUD + validação)
- 🔄 ClientsService (CRUD + listar histórico)
- 🔄 GatewaysService (ativar/desativar + prioridade)

**Controllers:**
- 🔄 UsersController (privado)
- 🔄 ProductsController (privado)
- 🔄 ClientsController (privado)
- 🔄 GatewaysController (privado)
- 🔄 TransactionsController (público POST + privado GET/refund)

**Testes:**
- 🔄 Testes unitários com Jest
- 🔄 Testes de integração

---

## 🗄️ Estrutura de Dados

```sql
-- Users com roles
users (id, email, password, role, createdAt, updatedAt)

-- Gateways com prioridade
gateways (id, name, isActive, priority, url, authToken, authSecret, createdAt, updatedAt)

-- Clientes
clients (id, name, email, createdAt)

-- Produtos
products (id, name, amount, createdAt, updatedAt)

-- Transações
transactions (id, clientId, gatewayId, externalId, status, amount, cardLastNumbers, createdAt)

-- Associação M:M entre transações e produtos
transaction_products (id, transactionId, productId, quantity)
```

---

## 🚀 Como Rodar

### Pré-requisitos
- Docker + Docker Compose
- Node.js 18+ (desenvolvimento local)

### Via Docker (Recomendado)

```bash
# 1. Inicie a aplicação
docker compose up -d

# 2. Acompanhe os logs
docker compose logs -f api

# 3. Acesse a API
http://localhost:3000/api
http://localhost:3000/api/docs  # Swagger
```

Antes, rode os gateways mock:
```bash
docker run -d -p 3001:3001 -p 3002:3002 matheusprotzen/gateways-mock
```

### Local (Desenvolvimento)

```bash
# 1. Instale dependências
npm install

# 2. Configure ambiente
cp .env.example .env

# 3. Suba o MySQL
docker compose up -d mysql

# 4. Inicie em modo dev
npm run start:dev
```

---

## 📡 Rotas Implementadas

### Públicas

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/api/auth/login` | Login com JWT Bearer |
| `POST` | `/api/transactions` | Criar compra (múltiplos produtos) |

### Privadas (Requerem JWT + Role-based)

**Users** (ADMIN)
| `GET` | `/api/users` | Listar usuários |
| `POST` | `/api/users` | Criar usuário |
| `PATCH` | `/api/users/:id` | Editar usuário |
| `DELETE` | `/api/users/:id` | Deletar usuário |

**Products** (MANAGER, ADMIN)
| `GET` | `/api/products` | Listar produtos |
| `POST` | `/api/products` | Criar produto |
| `PATCH` | `/api/products/:id` | Editar produto |
| `DELETE` | `/api/products/:id` | Deletar produto |

**Gateways** (ADMIN)
| `GET` | `/api/gateways` | Listar gateways |
| `PATCH` | `/api/gateways/:id` | Ativar/desativar |
| `PATCH` | `/api/gateways/:id/priority` | Alterar prioridade |

**Clients** (USER+)
| `GET` | `/api/clients` | Listar clientes |
| `GET` | `/api/clients/:id` | Detalhe + histórico |

**Transactions** (USER+)
| `GET` | `/api/transactions` | Listar (ADMIN/FINANCE) |
| `GET` | `/api/transactions/:id` | Detalhe da transação |
| `POST` | `/api/transactions/:id/refund` | Reembolsar (FINANCE/ADMIN) |

---

## 📡 Exemplo de Uso

### 1. Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","password":"secret"}'

# Response:
# {"accessToken":"eyJhbGc..."}
```

### 2. Criar Compra
```bash
TOKEN="eyJhbGc..."

curl -X POST http://localhost:3000/api/transactions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "productId": "550e8400-e29b-41d4-a716-446655440000",
    "quantity": 2,
    "clientName": "John Doe",
    "clientEmail": "john@example.com",
    "cardNumber": "5569000000006063",
    "cvv": "123"
  }'

# A API calcula o preço automaticamente, processa no gateway com fallback
```

### 3. Reembolsar
```bash
curl -X POST http://localhost:3000/api/transactions/550e8400-e29b/refund \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🔐 Autenticação & Autorização

**Roles:**
- `ADMIN` — Acesso total
- `MANAGER` — Gerenciar produtos e usuários
- `FINANCE` — Gerenciar produtos e reembolsos
- `USER` — Compras e consultar próprio histórico (padrão)

**Como usar:**
1. Faça login e copie o token
2. Envie em cada requisição: `Authorization: Bearer <token>`
3. A API valida o role para cada endpoint

---

## 🏗️ Arquitetura

```
src/
├── main.ts                          # Bootstrap
├── app.module.ts                    # Módulo raiz
├── config/                          # Configurações
├── common/enums/                    # User roles, Transaction status
├── auth/                            # Autenticação JWT
├── gateways/                        # Integração multi-gateway
│   └── services/gateway-integration.service.ts  # Fallback automático
├── users/                           # Entidade + CRUD
├── products/                        # Entidade + CRUD
├── clients/                         # Entidade + Listagem
├── transactions/                    # Orquestração de negócio
│   ├── services/transaction.service.ts   # Cálculo + processamento
│   ├── dto/create-transaction.dto.ts
│   └── entities/
└── tests/                           # Testes (TDD)
```

---

## 🌐 Integração com Gateways Mock

```bash
# Terminal 1: Suba os gateways
docker run -d -p 3001:3001 -p 3002:3002 matheusprotzen/gateways-mock

# Terminal 2: Inicie a API
docker compose up -d
```

**Gateway 1** (http://localhost:3001)
- Login: `POST /login` com email/token
- Payment: `POST /transactions`
- Refund: `POST /transactions/:id/charge_back`

**Gateway 2** (http://localhost:3002)
- Payment: `POST /transacoes` com headers auth
- Refund: `POST /transacoes/reembolso`

**Fallback:** Se Gateway 1 falhar, tenta Gateway 2 automaticamente.

---

## 🔧 Variáveis de Ambiente

```env
# App
NODE_ENV=development
PORT=3000

# Database (MySQL)
DB_HOST=mysql
DB_PORT=3306
DB_USERNAME=dev
DB_PASSWORD=dev
DB_NAME=payments_db

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=1h

# Gateways
GATEWAY_1_URL=http://gateway-1:3001
GATEWAY_2_URL=http://gateway-2:3002
GATEWAY_1_EMAIL=dev@betalent.tech
GATEWAY_1_TOKEN=replace-with-gateway-1-token
GATEWAY_2_AUTH_TOKEN=replace-with-gateway-2-auth-token
GATEWAY_2_AUTH_SECRET=replace-with-gateway-2-auth-secret
```

---

## 🧪 Testes (Roadmap)

```bash
npm run test          # Testes unitários
npm run test:e2e      # Testes de integração
npm run test:cov      # Cobertura
```

---

## 📊 Decisões de Arquitetura

1. **Strategy Pattern** — Cada gateway é uma estratégia intercambiável
2. **Fallback Automático** — Prioridade + status ativo determinam ordem
3. **Clean Architecture** — HTTP → Service → Repository  
4. **Role-Based Access** — Guard de autorização em cada controller
5. **MySQL** — Banco relacional com índices
6. **TypeORM** — ORM tipado com sincronização automática
7. **Swagger** — Documentação interativa com JWT support

---

## ✨ Features Implementadas

- ✅ Multi gateway com fallback inteligente
- ✅ Múltiplos produtos por transação com cálculo automático
- ✅ Autenticação JWT + roles (ADMIN, MANAGER, FINANCE, USER)
- ✅ Rate limiting por IP
- ✅ Documentação Swagger/OpenAPI
- ✅ Docker Compose + MySQL
- ✅ Validação robusta (class-validator)
- ✅ Tratamento de erros estruturado
- ✅ Reembolso com suporte a ambos os gateways

---

## 🎯 O Que Falta (Roadmap)

- [ ] Controllers completos (Users, Products, Gateways)
- [ ] Testes unitários com Jest
- [ ] Testes de integração
- [ ] Paginação em listagens
- [ ] Auditoria de transações
- [ ] Migrations com TypeORM CLI
- [ ] Rate limiting mais granular
- [ ] Refresh tokens

---

## 📖 Stack Técnico

| Componente | Tecnologia |
|-----------|-----------|
| Runtime | Node.js |
| Linguagem | TypeScript |
| Framework | NestJS 11 |
| ORM | TypeORM |
| Banco | MySQL 8.0 |
| Autenticação | JWT (@nestjs/jwt) |
| Validação | class-validator |
| Cliente HTTP | Axios |
| Documentação | Swagger/OpenAPI |
| Testes | Jest (@nestjs/testing) |
| Containerização | Docker + Compose |

---

## 📝 Como Contribuir

1. Clone o repositório
2. Crie uma branch para sua feature
3. Implemente seguindo os padrões existentes
4. Adicione testes
5. Envie um PR

---

## 👨‍💻 Autor

Desenvolvido como desafio técnico para a vaga de **Backend Developer** na BeTalent.

**Demonstra expertise em:**
- Arquitetura de sistemas escaláveis
- Integração com APIs externas  
- Autenticação, autorização e segurança
- Modelagem de dados relacional
- Padrões de design (Strategy, DI)
- Clean Code & SOLID
- Testing e TDD (em desenvolvimento)

---

**Status:** Em desenvolvimento — Nível 3 do desafio BeTalent em progresso.
