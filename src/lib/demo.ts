/**
 * Herkese açık demo hesabı.
 * Demo kullanıcısında kullanıcı/bot/anahtar yönetimi ve şifre değiştirme kapalıdır;
 * müşteri/iş/bayi/not işlemleri serbesttir (veriler her gece sıfırlanır).
 */
export const DEMO_EMAIL = "demo@example.com";

export function isDemoUser(u: { email: string } | null | undefined): boolean {
  return !!u && u.email.toLowerCase() === DEMO_EMAIL;
}

/** Demo hesabında kapalı işlemlerin standart yanıtı */
export const DEMO_BLOCKED = "Demo hesabında bu işlem kapalı.";
