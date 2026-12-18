/**
 * ============================================================================
 * DATA GALERI KENANGAN — "OUR MEMORIES" (50 FOTO)
 * ============================================================================
 * Simpan foto-foto Anda di folder: images/memories/
 * dengan nama file: memory-1.jpg sampai memory-50.jpg
 */

window.MEMORIES_DATA = Array.from({ length: 50 }, (_, index) => {
  const number = index + 1;
  return {
    image: `images/memories/memory-${number}.jpeg`,
    caption: `with you #${number}`
  };
});
