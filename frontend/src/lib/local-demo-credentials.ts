// Imported only inside the development branch. Never used by Cloud authentication.
export function checkDemoCredentials(username: string, password: string) {
  return username === "playschooladmin" && password === "admin";
}
