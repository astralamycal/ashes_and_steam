# Database Schema

## Summary

- [Database Type](#database-type)
- [Enums](#enums)
- [Table Structure](#table-structure)
- [Indexes and Constraints](#indexes-and-constraints)
- [Relationships](#relationships)
- [Database Diagram](#database-diagram)

## Database Type

- **Database system:** PostgreSQL
- **Source of truth:** `prisma/schema.prisma`. This document uses the physical names produced by Prisma `@map` and `@@map` annotations.

## Enums

### Roles

- `User`
- `Editor`
- `Admin`

### Shift

- `MATIN`
- `SOIR`

### EventType

- `RAVITAILLEMENT`
- `MAINTENANCE`
- `COUVRE_FEU`
- `AUTRE`

### Type

- `INFO`
- `WARNING`
- `ERROR`

### LogCategory

- `EVENT`
- `MARKET`
- `VOTE`
- `ALERT`
- `SURVIVOR`

### Status

- `PENDING`
- `PAID`
- `FAILED`
- `CANCELED`

## Table Structure

`?` marks a nullable column. Prisma `String` columns use PostgreSQL `TEXT` unless annotated otherwise. `DateTime` uses `TIMESTAMP(3)` unless annotated otherwise. `SERIAL` denotes an autoincrementing integer primary key.

### users

| Column          | PostgreSQL type | Constraints              | References       |
| --------------- | --------------- | ------------------------ | ---------------- |
| `id`            | SERIAL          | PK                       |                  |
| `role`          | Roles           | NOT NULL, default `User` |                  |
| `username`      | TEXT            | NOT NULL, UNIQUE         |                  |
| `email`         | TEXT            | NOT NULL, UNIQUE         |                  |
| `password`      | TEXT            | NOT NULL                 |                  |
| `wallet`        | NUMERIC(10,2)?  | default `10.00`          |                  |
| `promo_code_id` | INTEGER?        |                          | `promo_codes.id` |

### products

| Column        | PostgreSQL type | Constraints           | References |
| ------------- | --------------- | --------------------- | ---------- |
| `id`          | SERIAL          | PK                    |            |
| `name`        | TEXT            | NOT NULL, UNIQUE      |            |
| `description` | TEXT            | NOT NULL              |            |
| `unit_price`  | NUMERIC(10,2)   | NOT NULL              |            |
| `stock`       | INTEGER         | NOT NULL              |            |
| `image_url`   | TEXT            | NOT NULL              |            |
| `like`        | INTEGER         | NOT NULL, default `0` |            |
| `vue`         | INTEGER         | NOT NULL, default `0` |            |

### transactions

| Column              | PostgreSQL type | Constraints                         | References       | Notes                                               |
| ------------------- | --------------- | ----------------------------------- | ---------------- | --------------------------------------------------- |
| `id`                | SERIAL          | PK                                  |                  |                                                     |
| `user_id`           | INTEGER         | NOT NULL                            | `users.id`       |                                                     |
| `total_price`       | NUMERIC(10,2)   | NOT NULL                            |                  |                                                     |
| `discount_amount`   | NUMERIC(10,2)   | NOT NULL, default `0`               |                  | Fixed copper amount applied, capped at the subtotal |
| `promo_code_id`     | INTEGER?        |                                     | `promo_codes.id` | Optional applied code                               |
| `status`            | Status          | NOT NULL, default `PENDING`         |                  |                                                     |
| `stripe_session_id` | TEXT?           | UNIQUE                              |                  |                                                     |
| `date`              | TIMESTAMP(3)    | NOT NULL, default current timestamp |                  |                                                     |

### product_transactions

| Column           | PostgreSQL type | Constraints | References        | Notes                      |
| ---------------- | --------------- | ----------- | ----------------- | -------------------------- |
| `id`             | SERIAL          | PK          |                   |                            |
| `transaction_id` | INTEGER         | NOT NULL    | `transactions.id` |                            |
| `product_id`     | INTEGER         | NOT NULL    | `products.id`     |                            |
| `quantity`       | INTEGER         | NOT NULL    |                   |                            |
| `unit_price`     | NUMERIC(10,2)   | NOT NULL    |                   | Price per unit at purchase |

### event

| Column  | PostgreSQL type | Constraints | References |
| ------- | --------------- | ----------- | ---------- |
| `id`    | SERIAL          | PK          |            |
| `title` | TEXT            | NOT NULL    |            |
| `type`  | EventType       | NOT NULL    |            |
| `date`  | TIMESTAMP(3)    | NOT NULL    |            |

### entries

| Column     | PostgreSQL type | Constraints | References |
| ---------- | --------------- | ----------- | ---------- |
| `id`       | SERIAL          | PK          |            |
| `event_id` | INTEGER?        |             | `event.id` |
| `user_id`  | INTEGER         | NOT NULL    | `users.id` |
| `notes`    | TEXT            | NOT NULL    |            |
| `date`     | DATE            | NOT NULL    |            |
| `shift`    | Shift           | NOT NULL    |            |

### decrees

| Column        | PostgreSQL type | Constraints              | References |
| ------------- | --------------- | ------------------------ | ---------- |
| `id`          | SERIAL          | PK                       |            |
| `title`       | TEXT            | NOT NULL                 |            |
| `creator_id`  | INTEGER         | NOT NULL                 | `users.id` |
| `description` | TEXT            | NOT NULL                 |            |
| `expiration`  | TIMESTAMP(3)    | NOT NULL                 |            |
| `open`        | BOOLEAN         | NOT NULL, default `true` |            |

### votes

| Column      | PostgreSQL type | Constraints | References   |
| ----------- | --------------- | ----------- | ------------ |
| `id`        | SERIAL          | PK          |              |
| `decree_id` | INTEGER         | NOT NULL    | `decrees.id` |
| `user_id`   | INTEGER         | NOT NULL    | `users.id`   |
| `vote`      | BOOLEAN         | NOT NULL    |              |

### copper_values

| Column  | PostgreSQL type | Constraints                         |
| ------- | --------------- | ----------------------------------- |
| `id`    | SERIAL          | PK                                  |
| `value` | NUMERIC(10,2)   | NOT NULL                            |
| `trend` | NUMERIC(10,2)   | NOT NULL                            |
| `date`  | TIMESTAMP(3)    | NOT NULL, default current timestamp |

### two_factor_auth

| Column       | PostgreSQL type | Constraints                         | References |
| ------------ | --------------- | ----------------------------------- | ---------- |
| `id`         | SERIAL          | PK                                  |            |
| `user_id`    | INTEGER         | NOT NULL                            | `users.id` |
| `code_hash`  | TEXT            | NOT NULL                            |            |
| `used_at`    | TIMESTAMP(3)?   |                                     |            |
| `enabled`    | BOOLEAN         | NOT NULL, default `false`           |            |
| `expiration` | TIMESTAMP(3)    | NOT NULL                            |            |
| `date`       | TIMESTAMP(3)    | NOT NULL, default current timestamp |            |

`code_hash` stores the hashed verification code, never the plaintext code. `used_at` records when the one-time code was consumed. `enabled` indicates whether two-factor authentication is enabled for the user; it does not indicate whether a particular code is valid or unused. Failed-attempt counting is handled by application logic and is not persisted in this table.

### promo_codes

| Column       | PostgreSQL type | Constraints              |
| ------------ | --------------- | ------------------------ |
| `id`         | SERIAL          | PK                       |
| `code`       | TEXT            | NOT NULL, UNIQUE         |
| `discount`   | NUMERIC(10,2)   | NOT NULL                 |
| `expiration` | TIMESTAMP(3)    | NOT NULL                 |
| `active`     | BOOLEAN         | NOT NULL, default `true` |

`discount` is a fixed amount in copper, not a percentage. At checkout, the applied
discount is capped at the transaction subtotal, and the resulting amount is stored
in `transactions.discount_amount`.

### messages

| Column        | PostgreSQL type | Constraints                         | References |
| ------------- | --------------- | ----------------------------------- | ---------- |
| `id`          | SERIAL          | PK                                  |            |
| `sender_id`   | INTEGER         | NOT NULL                            | `users.id` |
| `receiver_id` | INTEGER?        |                                     | `users.id` |
| `content`     | TEXT            | NOT NULL                            |            |
| `created_at`  | TIMESTAMP(3)    | NOT NULL, default current timestamp |            |

### product_likes

| Column       | PostgreSQL type | Constraints | References    |
| ------------ | --------------- | ----------- | ------------- |
| `id`         | SERIAL          | PK          |               |
| `product_id` | INTEGER         | NOT NULL    | `products.id` |
| `user_id`    | INTEGER         | NOT NULL    | `users.id`    |

### logs

| Column       | PostgreSQL type | Constraints                         | References |
| ------------ | --------------- | ----------------------------------- | ---------- |
| `id`         | SERIAL          | PK                                  |            |
| `type`       | Type            | NOT NULL                            |            |
| `category`   | LogCategory     | NOT NULL, default `SURVIVOR`        |            |
| `message`    | TEXT            | NOT NULL                            |            |
| `user_id`    | INTEGER?        |                                     | `users.id` |
| `created_at` | TIMESTAMP(3)    | NOT NULL, default current timestamp |            |

### session

| Column   | PostgreSQL type | Constraints |
| -------- | --------------- | ----------- |
| `sid`    | VARCHAR         | PK          |
| `sess`   | JSON            | NOT NULL    |
| `expire` | TIMESTAMP(6)    | NOT NULL    |

### cart

| Column    | PostgreSQL type | Constraints      | References |
| --------- | --------------- | ---------------- | ---------- |
| `id`      | SERIAL          | PK               |            |
| `user_id` | INTEGER         | NOT NULL, UNIQUE | `users.id` |

### cart_products

| Column       | PostgreSQL type | Constraints | References    |
| ------------ | --------------- | ----------- | ------------- |
| `id`         | SERIAL          | PK          |               |
| `cart_id`    | INTEGER         | NOT NULL    | `cart.id`     |
| `product_id` | INTEGER         | NOT NULL    | `products.id` |
| `quantity`   | INTEGER         | NOT NULL    |               |

The pair (`cart_id`, `product_id`) is unique.

### product_prices

| Column       | PostgreSQL type | Constraints                         | References    |
| ------------ | --------------- | ----------------------------------- | ------------- |
| `id`         | SERIAL          | PK                                  |               |
| `product_id` | INTEGER         | NOT NULL                            | `products.id` |
| `price`      | NUMERIC(10,2)   | NOT NULL                            |               |
| `created_at` | TIMESTAMP(3)    | NOT NULL, default current timestamp |               |

### _AuthorizedCodes

Prisma-managed implicit many-to-many join table for authorized promo codes.

| Column | PostgreSQL type | Constraints               | References       |
| ------ | --------------- | ------------------------- | ---------------- |
| `A`    | INTEGER         | PK, part of composite key | `promo_codes.id` |
| `B`    | INTEGER         | PK, part of composite key | `users.id`       |

## Indexes and Constraints

- `users`: unique `username` and `email`; indexes on `role` and `wallet`.
- `products`: unique `name`.
- `transactions`: unique `stripe_session_id`; indexes on `user_id` and `promo_code_id`.
- `product_transactions`: indexes on `transaction_id` and `product_id`.
- `event`: index on `date`.
- `entries`: unique (`user_id`, `date`, `shift`); indexes on `event_id`, `user_id`, and `date`.
- `decrees`: index on `open`.
- `votes`: unique (`decree_id`, `user_id`); index on `user_id`.
- `two_factor_auth`: index on `user_id`.
- `promo_codes`: unique `code`.
- `messages`: indexes on (`sender_id`, `created_at`), (`receiver_id`, `created_at`), and `created_at`.
- `product_likes`: unique (`product_id`, `user_id`); index on `user_id`.
- `logs`: index on `created_at`.
- `session`: index on `expire`, named `IDX_session_expire`.
- `cart`: unique `user_id`; index on `user_id`.
- `cart_products`: unique (`cart_id`, `product_id`); index on `product_id`.
- `product_prices`: index on (`product_id`, `created_at`).
- `_AuthorizedCodes`: composite primary key (`A`, `B`); index on `B`.

## Relationships

- `users.promo_code_id` -> `promo_codes.id`: optional many-to-one (`UsedPromoCode`).
- `users` <-> `promo_codes`: implicit many-to-many (`AuthorizedCodes`), stored in `_AuthorizedCodes`.
- `transactions.user_id` -> `users.id`: many-to-one.
- `transactions.promo_code_id` -> `promo_codes.id`: optional many-to-one.
- `product_transactions.transaction_id` -> `transactions.id`: many-to-one.
- `product_transactions.product_id` -> `products.id`: many-to-one.
- `entries.event_id` -> `event.id`: optional many-to-one.
- `entries.user_id` -> `users.id`: many-to-one.
- `decrees.creator_id` -> `users.id`: many-to-one.
- `votes.decree_id` -> `decrees.id`: many-to-one.
- `votes.user_id` -> `users.id`: many-to-one.
- `two_factor_auth.user_id` -> `users.id`: many-to-one, cascade delete.
- `messages.sender_id` -> `users.id`: many-to-one (`SentMessages`).
- `messages.receiver_id` -> `users.id`: optional many-to-one (`ReceivedMessages`).
- `product_likes.product_id` -> `products.id`: many-to-one, cascade delete.
- `product_likes.user_id` -> `users.id`: many-to-one, cascade delete.
- `logs.user_id` -> `users.id`: optional many-to-one; deleting a user sets this field to null.
- `cart.user_id` -> `users.id`: one-to-one, cascade delete.
- `cart_products.cart_id` -> `cart.id`: many-to-one, cascade delete.
- `cart_products.product_id` -> `products.id`: many-to-one, cascade delete.
- `product_prices.product_id` -> `products.id`: many-to-one, cascade delete.

## Database Diagram

```mermaid
erDiagram
    users }o--o| promo_codes : uses
    promo_codes ||--o{ _AuthorizedCodes : authorized_by
    users ||--o{ _AuthorizedCodes : authorizes
    users ||--o{ transactions : places
    promo_codes o|--o{ transactions : applied_to
    transactions ||--o{ product_transactions : contains
    products ||--o{ product_transactions : purchased
    event o|--o{ entries : linked_to
    users ||--o{ entries : registers
    users ||--o{ decrees : creates
    decrees ||--o{ votes : receives
    users ||--o{ votes : casts
    users ||--o{ two_factor_auth : configures
    users ||--o{ messages : sends
    users o|--o{ messages : receives
    products ||--o{ product_likes : receives
    users ||--o{ product_likes : creates
    users o|--o{ logs : authors
    users ||--o| cart : owns
    cart ||--o{ cart_products : contains
    products ||--o{ cart_products : selected
    products ||--o{ product_prices : price_history

    users {
        INTEGER id PK
        Roles role
        TEXT username UK
        TEXT email UK
        TEXT password
        NUMERIC wallet
        INTEGER promo_code_id FK
    }
    products {
        INTEGER id PK
        TEXT name UK
        TEXT description
        NUMERIC unit_price
        INTEGER stock
        TEXT image_url
        INTEGER like
        INTEGER vue
    }
    transactions {
        INTEGER id PK
        INTEGER user_id FK
        NUMERIC total_price
        NUMERIC discount_amount
        INTEGER promo_code_id FK
        Status status
        TEXT stripe_session_id UK
        TIMESTAMP date
    }
    product_transactions {
        INTEGER id PK
        INTEGER transaction_id FK
        INTEGER product_id FK
        INTEGER quantity
        NUMERIC unit_price
    }
    event {
        INTEGER id PK
        TEXT title
        EventType type
        TIMESTAMP date
    }
    entries {
        INTEGER id PK
        INTEGER event_id FK
        INTEGER user_id FK
        TEXT notes
        DATE date
        Shift shift
    }
    decrees {
        INTEGER id PK
        TEXT title
        INTEGER creator_id FK
        TEXT description
        TIMESTAMP expiration
        BOOLEAN open
    }
    votes {
        INTEGER id PK
        INTEGER decree_id FK
        INTEGER user_id FK
        BOOLEAN vote
    }
    copper_values {
        INTEGER id PK
        NUMERIC value
        NUMERIC trend
        TIMESTAMP date
    }
    two_factor_auth {
        INTEGER id PK
        INTEGER user_id FK
        TEXT code_hash
        TIMESTAMP used_at
        BOOLEAN enabled
        TIMESTAMP expiration
        TIMESTAMP date
    }
    promo_codes {
        INTEGER id PK
        TEXT code UK
        NUMERIC discount
        TIMESTAMP expiration
        BOOLEAN active
    }
    _AuthorizedCodes {
        INTEGER A PK, FK
        INTEGER B PK, FK
    }
    messages {
        INTEGER id PK
        INTEGER sender_id FK
        INTEGER receiver_id FK
        TEXT content
        TIMESTAMP created_at
    }
    product_likes {
        INTEGER id PK
        INTEGER product_id FK
        INTEGER user_id FK
    }
    logs {
        INTEGER id PK
        Type type
        LogCategory category
        TEXT message
        INTEGER user_id FK
        TIMESTAMP created_at
    }
    session {
        VARCHAR sid PK
        JSON sess
        TIMESTAMP(6) expire
    }
    cart {
        INTEGER id PK
        INTEGER user_id FK, UK
    }
    cart_products {
        INTEGER id PK
        INTEGER cart_id FK
        INTEGER product_id FK
        INTEGER quantity
    }
    product_prices {
        INTEGER id PK
        INTEGER product_id FK
        NUMERIC price
        TIMESTAMP created_at
    }
```
