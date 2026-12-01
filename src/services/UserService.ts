import { prisma } from "../../db-conn/db.ts";

export function createUser(data: any, client = prisma) {
  return client.user.create({ data });
}

export function findUserById(id: number, client = prisma) {
  return client.user.findUnique({ where: { id } });
}

export function findUserByUsername(username: string, client = prisma) {
  return client.user.findUnique({ where: { username } });
}

export function updateUser(id: number, data: any, client = prisma) {
  return client.user.update({ where: { id }, data });
}

export function deleteUser(id: number, client = prisma) {
  return client.user.delete({ where: { id } });
}
