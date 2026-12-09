"use client";
import { useState } from "react";
import "./styles.css";

function WorkshopCard({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="workshop">
      <h2>{title}</h2>
      <p>Свободных мест: 3</p>
      <button type="button" aria-expanded={open} aria-controls="details"
        onClick={() => setOpen(!open)}>
        {open ? "Скрыть время" : "Показать время"}
      </button>
      <p id="details" hidden={!open}>Начало в 18:00</p>
    </article>
  );
}

export default function Page() {
  return (
    <main className="schedule">
      <h1>Расписание мастерской</h1>
      <WorkshopCard title="Чашка ручной лепки" />
    </main>
  );
}

