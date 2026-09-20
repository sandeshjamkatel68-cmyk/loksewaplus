const SITE_URL = "https://www.loksewaplus.com";

function buildMessage(setTitle: string, score: number, maxScore: number, percentage: number) {
  return (
    `I scored ${score}/${maxScore} (${percentage}%) on "${setTitle}" on Loksewa Plus. ` +
    `Practice free Loksewa MCQs in Nepali & English: ${SITE_URL}`
  );
}

/** Native share sheet where available (Android WebView/Chrome), WhatsApp web link otherwise. */
export async function shareScore(setTitle: string, score: number, maxScore: number, percentage: number) {
  const text = buildMessage(setTitle, score, maxScore, percentage);

  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ text, url: SITE_URL });
      return;
    } catch {
      // User dismissed the share sheet, or the browser rejected it — fall
      // through to the WhatsApp link rather than leaving the tap silent.
    }
  }

  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
}
