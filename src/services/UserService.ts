
export function createUser(data: any, client:any) {
  return client.user.create({ data });
}

export function findUserById(id: number, client:any) {
  return client.user.findUnique({ where: { id } });
}

export function findUserByUsername(username: string, client:any) {
  return client.user.findUnique({ where: { username } });
}

export function updateUser(id: number, data: any, client:any) {
  return client.user.update({ where: { id }, data });
}

export function deleteUser(id: number, client:any) {
  return client.user.delete({ where: { id } });
}
