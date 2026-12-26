"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { useLang } from "@/lib/i18n";
import { openEnquiry } from "@/lib/enquiry";
import { studio } from "@/data/studio";

/** The conversation inside the studio: two short questions, then the visitor's own email app. */
export default function StudioTalk({ open, ref }: { open: boolean; ref: Ref<HTMLDivElement> }) {
  const { t } = useLang();
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState(false);
  const question = useRef<HTMLHeadingElement>(null);

  /* Each new question takes the focus, so keyboard and screen reader users land on it. Never on page load. */
  const shown = useRef(open ? 0 : -1);
  useEffect(() => {
    const now = open ? step : -1;
    if (now === shown.current) return;
    shown.current = now;
    if (open) question.current?.focus({ preventScroll: true });
  }, [open, step]);

  const goTo = (next: number) => {
    setError(false);
    setStep(next);
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (step === 0) {
      if (message.trim()) goTo(1);
      else setError(true);
      return;
    }
    if (!name.trim() || !e.currentTarget.checkValidity()) {
      setError(true);
      return;
    }
    openEnquiry({ name: name.trim(), email: email.trim(), message: message.trim() });
    goTo(2);
  };

  return (
    <div ref={ref} className="studio-talk" hidden={!open}>
      <form onSubmit={onSubmit} noValidate aria-labelledby="studio-talk-question">
        <p className="studio-talk__step">{step < 2 ? `${step + 1} / 2` : t.visit.talk}</p>
        <h3 id="studio-talk-question" ref={question} tabIndex={-1}>
          {step < 2 ? t.visit.questions[step] : t.form.successTitle}
        </h3>

        {step === 0 && (
          <label>
            <span>{t.form.message}</span>
            <textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t.form.messagePlaceholder} />
          </label>
        )}

        {step === 1 && (
          <>
            <label>
              <span>{t.form.name}</span>
              <input type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} placeholder={t.form.namePlaceholder} />
            </label>
            <label>
              <span>{t.form.email}</span>
              <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.form.emailPlaceholder} />
            </label>
          </>
        )}

        {step === 2 && <p className="studio-talk__done">{t.form.successBody}</p>}

        {error && <p role="alert" className="studio-talk__error">{step === 0 ? t.visit.needMessage : t.visit.needContact}</p>}

        <div className="studio-talk__actions">
          {step < 2 && <button type="submit" className="studio-talk__next">{step === 0 ? t.visit.next : t.form.send}</button>}
          {step > 0 && (
            <button type="button" className="studio-talk__back" onClick={() => goTo(0)}>
              {step === 2 ? t.form.again : t.visit.back}
            </button>
          )}
        </div>
      </form>
      <p className="studio-talk__direct">
        {t.visit.direct} <a href={studio.phoneHref}>{studio.phone}</a> <a href={`mailto:${studio.email}`}>{studio.email}</a>
      </p>
    </div>
  );
}
