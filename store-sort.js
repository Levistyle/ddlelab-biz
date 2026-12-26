// Set data-listed-on to the store listing date (YYYY-MM-DD) on each product card.
for (const grid of document.querySelectorAll('.store-grid-tiles')) {
  const cards = Array.from(grid.children).filter(card => card.matches('.store-tile'));
  const sorted = [...cards].sort((first, second) => {
    const firstDate = first.dataset.listedOn ?? '';
    const secondDate = second.dataset.listedOn ?? '';
    return secondDate.localeCompare(firstDate);
  });

  if (sorted.some((card, index) => card !== cards[index])) {
    grid.append(...sorted);
  }
}
