import assert from "node:assert/strict";
import { test } from "node:test";
import { Prisma } from "../generated/prisma/client.ts";
import { toAdminOrderDto, toPromoCodeDto } from "../src/mappers/checkout.mapper.ts";
import {
    toAirStatusDto,
    toDecreeDto,
    toEntryDto,
    toEventDto,
    toLogDto,
    toMessageDto,
} from "../src/mappers/colony.mapper.ts";
import { toCopperValueDto, toProductDto, toProductLikeDto } from "../src/mappers/catalog.mapper.ts";
import { toPublicUser } from "../src/mappers/user.mapper.ts";

test("public user conversion omits sensitive account fields", () => {
    const user = {
        id: 9,
        username: "other-user",
        role: "User" as const,
        email: "other@example.test",
        wallet: "120.00",
        password: "hashed-password",
        code_hash: "two-factor-hash",
    };

    assert.deepEqual(toPublicUser(user), {
        id: 9,
        username: "other-user",
        role: "User",
    });
});

test("admin order conversion serializes dates and hides another user's email", () => {
    const order = {
        id: 3,
        totalPrice: "12.50",
        discountAmount: "1.00",
        status: "PAID" as const,
        date: new Date("2026-12-01T10:00:00.000Z"),
        user: {
            id: 9,
            username: "other-user",
            role: "User" as const,
            email: "other@example.test",
        },
        products: [
            {
                productId: 2,
                name: "Water",
                quantity: 1,
                unitPrice: "12.50",
            },
        ],
    };

    assert.deepEqual(toAdminOrderDto(order), {
        id: 3,
        totalPrice: "12.50",
        discountAmount: "1.00",
        status: "PAID",
        date: "2026-12-01T10:00:00.000Z",
        products: [
            {
                productId: 2,
                name: "Water",
                quantity: 1,
                unitPrice: "12.50",
            },
        ],
        user: {
            id: 9,
            username: "other-user",
            role: "User",
        },
    });
});

test("domain DTO mappers convert snake_case, Decimal amounts, and dates consistently", () => {
    const date = new Date("2026-12-01T10:00:00.000Z");

    assert.deepEqual(
        toProductDto({
            id: 1,
            name: "Water",
            description: "Bottled water",
            category_id: 2,
            category: { id: 2, name: "Provisions" },
            unit_price: new Prisma.Decimal("12.5"),
            stock: 4,
            image_url: "https://example.test/water.png",
            like: 3,
            vue: 9,
        }),
        {
            id: 1,
            name: "Water",
            description: "Bottled water",
            categoryId: 2,
            category: { id: 2, name: "Provisions" },
            unitPrice: "12.50",
            stock: 4,
            imageUrl: "https://example.test/water.png",
            likeCount: 3,
            viewCount: 9,
        },
    );

    assert.deepEqual(toProductLikeDto({ productId: 1, likes: 3, liked: true }), {
        productId: 1,
        likes: 3,
        liked: true,
    });

    assert.deepEqual(
        toDecreeDto({
            id: 4,
            title: "Rationing",
            description: "Coal rationing",
            creator_id: 1,
            expiration: date,
            open: true,
            creator: { id: 1, username: "admin" },
        }),
        {
            id: 4,
            title: "Rationing",
            description: "Coal rationing",
            creatorId: 1,
            expiration: "2026-12-01T10:00:00.000Z",
            open: true,
            creator: { id: 1, username: "admin" },
        },
    );

    assert.deepEqual(
        toMessageDto({
            id: 5,
            content: "Hello",
            sender_id: 1,
            receiver_id: 2,
            created_at: date,
            sender: { id: 1, username: "editor" },
            receiver: { id: 2, username: "admin" },
        }),
        {
            id: 5,
            content: "Hello",
            senderId: 1,
            receiverId: 2,
            createdAt: "2026-12-01T10:00:00.000Z",
            sender: { id: 1, username: "editor" },
            receiver: { id: 2, username: "admin" },
        },
    );

    assert.deepEqual(
        toPromoCodeDto({
            id: 6,
            code: "STEAM10",
            discount: new Prisma.Decimal("10"),
            expiration: date,
            active: true,
        }),
        {
            id: 6,
            code: "STEAM10",
            discount: "10.00",
            expiration: "2026-12-01T10:00:00.000Z",
            active: true,
        },
    );

    assert.deepEqual(toCopperValueDto({ id: 7, value: "19.50", trend: "1.00", date }), {
        id: 7,
        value: "19.50",
        trend: "1.00",
        date: "2026-12-01T10:00:00.000Z",
    });

    assert.deepEqual(
        toAirStatusDto({
            level: 40,
            threshold: 80,
            alert: false,
            manualAlert: false,
            updatedAt: date,
        }),
        {
            level: 40,
            threshold: 80,
            alert: false,
            manualAlert: false,
            updatedAt: "2026-12-01T10:00:00.000Z",
        },
    );

    assert.deepEqual(
        toEntryDto({
            id: 8,
            eventId: 3,
            userId: 1,
            notes: "All clear",
            date,
            shift: "MATIN",
            event: { id: 3, title: "Inspection" },
        }),
        {
            id: 8,
            eventId: 3,
            userId: 1,
            notes: "All clear",
            date: "2026-12-01T10:00:00.000Z",
            shift: "MATIN",
            event: { id: 3, title: "Inspection" },
        },
    );

    assert.deepEqual(toEventDto({ id: 3, title: "Inspection", type: "MAINTENANCE", date }), {
        id: 3,
        title: "Inspection",
        type: "MAINTENANCE",
        date: "2026-12-01T10:00:00.000Z",
    });

    assert.deepEqual(
        toLogDto({
            id: 9,
            type: "INFO",
            category: "SURVIVOR",
            message: "Booted",
            user_id: null,
            userId: null,
            createdAt: date,
        } as never),
        {
            id: 9,
            type: "INFO",
            category: "SURVIVOR",
            message: "Booted",
            userId: null,
            createdAt: "2026-12-01T10:00:00.000Z",
        },
    );
});
