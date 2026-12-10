// Lidas em tempo de execução (sem prefixo NEXT_PUBLIC_), então basta configurar
// as variáveis de ambiente no EasyPanel, sem build args.
export const SUPABASE_URL = process.env.SUPABASE_URL!;
export const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY!;
