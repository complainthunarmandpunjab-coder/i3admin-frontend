/**
 * Cleans and formats phone number for WhatsApp usage.
 * Handles Pakistani numbers, international numbers, removes extraneous symbols,
 * and strips leading prefixes like 'p:', '+', spaces, hyphens, and leading 0s.
 */
export const formatWhatsAppNumber = (phone: string | undefined | null): string => {
  if (!phone) return '';
  
  // Remove prefix like "p:" often found in Meta Lead Gen webhook outputs
  let cleaned = String(phone).replace(/^p:/i, '').trim();

  // Remove any character except digits and leading '+'
  cleaned = cleaned.replace(/[^\d+]/g, '');

  // If starts with '+', remove it
  if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  }

  // If starts with 00 (e.g. 00923001234567), remove leading 00
  if (cleaned.startsWith('00')) {
    cleaned = cleaned.substring(2);
  }

  // Handle typical Pakistan mobile format: 03001234567 (11 digits starting with 03) -> 923001234567
  if (/^03\d{9}$/.test(cleaned)) {
    cleaned = '92' + cleaned.substring(1);
  }

  // Handle 3001234567 (10 digits starting with 3) -> 923001234567
  if (/^3\d{9}$/.test(cleaned)) {
    cleaned = '92' + cleaned;
  }

  return cleaned;
};

/**
 * Generates WhatsApp URL (web or universal app link)
 * mode: 'app' (whatsapp://send?phone=...) or 'web' (https://web.whatsapp.com/send?phone=...) or 'universal' (https://wa.me/...)
 */
export const getWhatsAppLink = (
  phone: string | undefined | null,
  text?: string,
  mode: 'universal' | 'web' | 'app' = 'universal'
): string => {
  const formattedNumber = formatWhatsAppNumber(phone);
  if (!formattedNumber) return '';

  const encodedText = text ? encodeURIComponent(text) : '';
  const textParam = encodedText ? `text=${encodedText}` : '';

  if (mode === 'web') {
    return `https://web.whatsapp.com/send?phone=${formattedNumber}${textParam ? `&${textParam}` : ''}`;
  }

  if (mode === 'app') {
    return `whatsapp://send?phone=${formattedNumber}${textParam ? `&${textParam}` : ''}`;
  }

  // Universal wa.me works seamlessly across mobile app and desktop browser
  return `https://wa.me/${formattedNumber}${textParam ? `?${textParam}` : ''}`;
};

/**
 * Open WhatsApp directly based on user preference or dropdown
 */
export const openWhatsApp = (phone: string | undefined | null, text?: string, mode: 'universal' | 'web' | 'app' = 'universal') => {
  const url = getWhatsAppLink(phone, text, mode);
  if (!url) {
    alert('Invalid phone number for WhatsApp.');
    return;
  }

  if (mode === 'app') {
    // Protocol handler for WhatsApp Desktop or Mobile App
    window.location.href = url;
  } else {
    // Open in a new tab for Web or Universal
    window.open(url, '_blank', 'noopener,noreferrer');
  }
};
