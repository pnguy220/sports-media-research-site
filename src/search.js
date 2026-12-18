export function searchKey(value) {
  return value.normalize('NFD').replace(/[\p{M}.'’]/gu, '').toLowerCase().trim();
}
