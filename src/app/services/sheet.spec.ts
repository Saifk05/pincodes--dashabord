import { TestBed } from '@angular/core/testing';

import { Sheet } from './sheet';

describe('Sheet', () => {
  let service: Sheet;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Sheet);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
