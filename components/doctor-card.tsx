import { formatExperience, specialtyLabel, type Doctor } from "@/lib/doctors";

function initials(fullName: string): string {
  return fullName
    .split(" ")
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("");
}

export function DoctorCard({ doctor }: { doctor: Doctor }) {
  return (
    <article className="flex h-full flex-col rounded-card border border-line bg-surface p-6 shadow-card">
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-control bg-muted text-title font-semibold text-primary"
        >
          {initials(doctor.fullName)}
        </span>
        <div className="min-w-0">
          <h3 className="text-title font-semibold leading-tight">
            {doctor.fullName}
          </h3>
          <p className="mt-1 text-caption font-semibold text-primary">
            {specialtyLabel(doctor.specialty)}
          </p>
        </div>
      </div>
      <p className="mt-5 text-caption text-secondary">
        Стаж: {formatExperience(doctor.experienceYears)}
      </p>
      <p className="mt-3 text-body text-secondary">{doctor.description}</p>
    </article>
  );
}
