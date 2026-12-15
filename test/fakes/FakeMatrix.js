'use strict';
/**
 * FakeMatrix — Fake-об'єкт: спрощена, але робоча реалізація інтерфейсу класу
 * Matrix, яку використовують функції gauss_forward / gauss_backward / gauss.
 *
 * Відмінності від справжнього класу:
 *  - створюється одразу з готового масиву (без get_matrix та printm);
 *  - swap_with_nonzero_row реалізовано коректно (міняє з ПЕРШИМ рядком,
 *    де елемент ненульовий, і не використовує неоголошену змінну);
 *  - веде простий журнал операцій (log), щоб тест міг перевірити, що робилось.
 */
class FakeMatrix {
  constructor(rows) {
    this.data = rows.map((row) => row.slice());
    this.log = [];
  }

  get_rows() {
    return this.data.length;
  }

  get_cols() {
    return this.data.length + 1;
  }

  get(i, j) {
    return this.data[i][j];
  }

  set(i, j, d) {
    this.data[i][j] = d;
  }

  mull_add(i, j, d) {
    this.log.push(['mull_add', i, j, d]);
    this.data[i] = this.data[i].map((value, k) => value + d * this.data[j][k]);
  }

  swap_with_nonzero_row(i) {
    this.log.push(['swap_with_nonzero_row', i]);
    for (let j = i + 1; j < this.get_rows(); j++) {
      if (this.data[j][i] !== 0) {
        [this.data[i], this.data[j]] = [this.data[j], this.data[i]];
        return;
      }
    }
  }

  exists_wrong_row() {
    const n = this.get_rows();
    return this.data.some((row) => row.slice(0, n).every((v) => v === 0) && row[n] !== 0);
  }

  exists_zero_row() {
    return this.data.some((row) => row.every((v) => v === 0));
  }
}

module.exports = FakeMatrix;
