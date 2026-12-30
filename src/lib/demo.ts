/** Demonstração pública: banco somente leitura e contas de exemplo. */
export const isDemo = process.env.DEMO_READONLY === "true";
export const demoAccount = { email: "dono@donodavenda.app", password: "demo1234" };
