import { studio } from "@/data/studio";
import { dictionaries } from "./i18n";

/** Opens the visitor's email app with the enquiry filled in. The studio always gets it in English. */
export function openEnquiry({ name, email, typeIndex, message }: { name: string; email: string; typeIndex?: number; message: string }) {
  const type = typeIndex === undefined ? "" : dictionaries.en.form.types[typeIndex];
  const subject = encodeURIComponent(`New ${type && `${type} `}project enquiry — ${name}`);
  const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n${type && `Project type: ${type}\n`}\n${message}`);
  window.location.href = `mailto:${studio.email}?subject=${subject}&body=${body}`;
}
