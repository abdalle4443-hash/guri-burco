/** Builds a wa.me link with a prefilled Somali message. Phone must be digits only, with country code. */
export function whatsappLink(phone: string | null | undefined, message: string): string | null {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (digits.length < 7) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function listingWhatsappMessage(title: string, neighborhood: string, id: string): string {
  const link = `${window.location.origin}${window.location.pathname}#/hanti/${id}`;
  return `Asc, waxaan xiiseeyay hantida "${title}" ee ${neighborhood}, Burco. Fadlan ii sheeg faahfaahin dheeraad ah. ${link}`;
}
