import { DoctorCatalog } from "@/components/doctor-catalog";

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-12">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-control bg-primary text-title font-semibold text-on-primary"
          >
            M
          </span>
          <div>
            <p className="text-title font-semibold leading-none">MedCare</p>
            <p className="mt-1 text-caption text-secondary">
              Поиск врача и запись на приём
            </p>
          </div>
        </div>
        <p className="rounded-control border border-line bg-surface px-3 py-1 text-caption text-secondary">
          Учебный проект
        </p>
      </header>

      <section className="mt-10">
        <p className="text-caption font-semibold text-primary">
          КАТАЛОГ СПЕЦИАЛИСТОВ
        </p>
        <h1 className="mt-4 max-w-3xl text-display font-semibold">
          Найдите врача, которому доверите здоровье
        </h1>
        <p className="mt-5 max-w-2xl text-body text-secondary">
          MedCare собирает специалистов в одном каталоге: выберите направление и
          посмотрите, кто ведёт приём. Данные на странице демонстрационные.
        </p>
      </section>

      <DoctorCatalog />

      <footer className="mt-12 border-t border-line pt-6 text-caption text-secondary">
        MedCare — учебный проект. Каталог не заменяет консультацию врача.
      </footer>
    </main>
  );
}
