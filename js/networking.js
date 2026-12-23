// SELECT ALL CARDS
const cards = document.querySelectorAll(".network-pro-card");

// Scroll reveal is handled by js/reveal.js (one shared observer)


// ----- PARALLAX TILT EFFECT -----
// Small, soft tilt (max ~5deg); CSS eases transform over 0.25s
cards.forEach(card => {
  card.addEventListener("mousemove", e => {
    const rect = card.getBoundingClientRect();

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = (y - centerY) / centerY * 5;
    const rotateY = (centerX - x) / centerX * 5;

    card.style.transform =
      `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
  });

  card.addEventListener("mouseleave", () => {
    card.style.transform = "translateY(0) scale(1)";
  });
});


// ----- CLICK FEEDBACK EFFECT -----
cards.forEach(card => {
  card.addEventListener("click", () => {
    card.classList.add("active");
    setTimeout(() => card.classList.remove("active"), 400);
  });
});
