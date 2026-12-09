
const doctors = [
  {
    id: 1,
    name: "Анна Сергеевна Иванова",
    specialty: "Кардиолог",
    rating: 4.9,
    reviews: 124,
    experience: 8,
    price: 2500,
    clinic: "Клиника «Здоровье+»",
    nextAppointment: "Сегодня, 16:00"
  },
  {
    id: 2,
    name: "Дарина Вячеславовна Алексеева",
    specialty: "Невролог",
    rating: 4.8,
    reviews: 98,
    experience: 12,
    price: 3000,
    clinic: "Медицинский центр «Медика»",
    nextAppointment: "Завтра, 10:30"
  },
  {
    id: 3,
    name: "Михаил Андреевич Петров",
    specialty: "Терапевт",
    rating: 4.7,
    reviews: 86,
    experience: 6,
    price: 1800,
    clinic: "Клиника «Здоровье+»",
    nextAppointment: "Сегодня, 18:00"
  },
  {
    id: 4,
    name: "Елена Викторовна Смирнова",
    specialty: "Дерматолог",
    rating: 5.0,
    reviews: 152,
    experience: 15,
    price: 3500,
    clinic: "Центр современной медицины",
    nextAppointment: "Завтра, 12:00"
  },
  {
    id: 5,
    name: "Александр Игоревич Волков",
    specialty: "Кардиолог",
    rating: 4.8,
    reviews: 73,
    experience: 10,
    price: 2200,
    clinic: "Медицинский центр «Медика»",
    nextAppointment: "Сегодня, 17:30"
  },
  {
    id: 6,
    name: "Мария Олеговна Кузнецова",
    specialty: "Невролог",
    rating: 4.9,
    reviews: 110,
    experience: 9,
    price: 2800,
    clinic: "Клиника «Здоровье+»",
    nextAppointment: "Завтра, 09:00"
  }
];

const doctorList = document.querySelector("#doctor-list");
const searchInput = document.querySelector("#doctor-search");
const searchButton = document.querySelector("#search-button");
const sortSelect = document.querySelector("#sort-select");
const resultsCount = document.querySelector("#results-count");
const emptyMessage = document.querySelector("#empty-message");
const filters = document.querySelector("#specialty-filters");
const compareCount = document.querySelector("#compare-count");
const compareToggle = document.querySelector("#compare-toggle");

let activeSpecialty = "all";
let favorites = new Set();
let compared = new Set();

function renderDoctors() {
  const params = new URLSearchParams(window.location.search);
  const state = params.get("state") || "success";

  if (state === "loading") {
    doctorList.innerHTML = '<p class="empty-message">Загружаем список врачей...</p>';
    resultsCount.textContent = "Загрузка";
    emptyMessage.hidden = true;
    return;
  }

  if (state === "error") {
    doctorList.innerHTML = '<p class="empty-message">Не удалось загрузить список врачей. Попробуйте обновить страницу.</p>';
    resultsCount.textContent = "Ошибка загрузки";
    emptyMessage.hidden = true;
    return;
  }

  if (state === "empty") {
    doctorList.innerHTML = "";
    resultsCount.textContent = "Найдено врачей: 0";
    emptyMessage.hidden = false;
    emptyMessage.textContent = "По вашему запросу ничего не найдено.";
    return;
  }
  const query = searchInput.value.trim().toLowerCase();

  let filteredDoctors = doctors.filter((doctor) => {
    const matchesSearch =
      doctor.name.toLowerCase().includes(query) ||
      doctor.specialty.toLowerCase().includes(query) ||
      doctor.clinic.toLowerCase().includes(query);

    const matchesSpecialty =
      activeSpecialty === "all" ||
      doctor.specialty === activeSpecialty;

    return matchesSearch && matchesSpecialty;
  });

  if (sortSelect.value === "price") {
    filteredDoctors.sort((a, b) => a.price - b.price);
  } else if (sortSelect.value === "experience") {
    filteredDoctors.sort((a, b) => b.experience - a.experience);
  } else {
    filteredDoctors.sort((a, b) => b.rating - a.rating);
  }

  doctorList.innerHTML = filteredDoctors.map((doctor) => `
    <article class="doctor-card">
      <div class="doctor-card__top">
        <div class="doctor-avatar" aria-hidden="true">
          ${doctor.name.charAt(0)}
        </div>

        <div class="doctor-info">
          <h3>${doctor.name}</h3>
          <p class="doctor-specialty">${doctor.specialty}</p>
          <p class="doctor-rating">
            ★ ${doctor.rating}
            <span>(${doctor.reviews} отзывов)</span>
          </p>
        </div>

        <button
          class="icon-button favorite-button ${favorites.has(doctor.id) ? "is-favorite" : ""}"
          data-favorite="${doctor.id}"
          type="button"
          aria-label="${favorites.has(doctor.id) ? "Убрать из избранного" : "Добавить в избранное"}"
          aria-pressed="${favorites.has(doctor.id)}"
        >
          ${favorites.has(doctor.id) ? "♥" : "♡"}
        </button>
      </div>

      <div class="doctor-details">
        <span>Стаж: ${doctor.experience} лет</span>
        <span>Ближайший приём: ${doctor.nextAppointment}</span>
      </div>

      <p class="doctor-clinic">${doctor.clinic}</p>

      <div class="doctor-card__bottom">
        <strong class="doctor-price">от ${doctor.price.toLocaleString("ru-RU")} ₽</strong>

        <button
          class="text-button"
          data-profile="${doctor.id}"
          type="button"
        >
          Подробнее о враче →
        </button>
      </div>

      <div class="doctor-actions">
        <button
          class="button compare-button ${compared.has(doctor.id) ? "is-selected" : ""}"
          data-compare="${doctor.id}"
          type="button"
          aria-pressed="${compared.has(doctor.id)}"
        >
          ${compared.has(doctor.id) ? "✓ В сравнении" : "+ Сравнить"}
        </button>

        <button
          class="button button--accent"
          data-book="${doctor.id}"
          type="button"
        >
          Записаться
        </button>
      </div>
    </article>
  `).join("");

  resultsCount.textContent = `Найдено врачей: ${filteredDoctors.length}`;
  emptyMessage.hidden = filteredDoctors.length !== 0;

  compareCount.textContent = compared.size;
}

filters.addEventListener("click", (event) => {
  const button = event.target.closest("[data-specialty]");

  if (!button) return;

  activeSpecialty = button.dataset.specialty;

  filters.querySelectorAll(".filter-button").forEach((filter) => {
    filter.classList.toggle("is-active", filter === button);
  });

  renderDoctors();
});

searchButton.addEventListener("click", renderDoctors);

searchInput.addEventListener("input", renderDoctors);

sortSelect.addEventListener("change", renderDoctors);

doctorList.addEventListener("click", (event) => {
  const favoriteButton = event.target.closest("[data-favorite]");
  const compareButton = event.target.closest("[data-compare]");
  const bookButton = event.target.closest("[data-book]");
  const profileButton = event.target.closest("[data-profile]");

  if (favoriteButton) {
    const id = Number(favoriteButton.dataset.favorite);

    if (favorites.has(id)) {
      favorites.delete(id);
    } else {
      favorites.add(id);
    }

    renderDoctors();
  }

  if (compareButton) {
    const id = Number(compareButton.dataset.compare);

    if (compared.has(id)) {
      compared.delete(id);
    } else if (compared.size < 3) {
      compared.add(id);
    } else {
      alert("Можно сравнить не более трёх врачей.");
    }

    renderDoctors();
  }

  if (bookButton) {
    const id = Number(bookButton.dataset.book);
    window.location.href = `booking.html?doctor=${id}`;
  }

  if (profileButton) {
    const id = Number(profileButton.dataset.profile);
    window.location.href = `doctor.html?id=${id}`;
  }
});

compareToggle.addEventListener("click", () => {
  if (compared.size < 2) {
    alert("Выберите минимум двух врачей для сравнения.");
    return;
  }

  const selectedDoctors = doctors.filter((doctor) =>
    compared.has(doctor.id)
  );

  const comparison = selectedDoctors
    .map((doctor) =>
      `${doctor.name}\n${doctor.specialty}\nРейтинг: ${doctor.rating}\nСтаж: ${doctor.experience} лет\nСтоимость: ${doctor.price} ₽`
    )
    .join("\n\n");

  alert(comparison);
});

document.querySelector("#assistant-button").addEventListener("click", () => {
  alert("ИИ-помощник будет добавлен на следующем этапе.");
});

renderDoctors();
 