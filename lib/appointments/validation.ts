export function validateAppointment(
  doctorId: number,
  date: string,
  time: string,
  now = new Date()
): string | null {
  if (!Number.isSafeInteger(doctorId) || doctorId <= 0) {
    return "Выберите врача.";
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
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
