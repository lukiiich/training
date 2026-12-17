function isValidCalendarDate(date: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1 || month < 1 || month > 12) return false;

  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [
    31,
    isLeapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  return day >= 1 && day <= daysInMonth[month - 1];
}

export function validateAppointment(
  doctorId: number,
  date: string,
  time: string,
  now = new Date()
): string | null {
  if (!Number.isSafeInteger(doctorId) || doctorId <= 0) {
    return "Выберите врача.";
  }

  if (!isValidCalendarDate(date)) {
    return "Укажите корректную дату.";
  }

  if (!/^\d{2}:\d{2}$/.test(time)) {
    return "Укажите корректное время.";
  }

  const [hours, minutes] = time.split(":").map(Number);
  if (hours > 23 || minutes > 59) {
    return "Укажите корректное время.";
  }

  const localToday = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");

  if (date < localToday) {
    return "Нельзя записаться на прошедшую дату.";
  }

  if (date === localToday) {
    if (
      hours < now.getHours() ||
      (hours === now.getHours() && minutes <= now.getMinutes())
    ) {
      return "Это время уже прошло.";
    }
  }

  return null;
}
