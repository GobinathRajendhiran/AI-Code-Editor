import { TestBed } from '@angular/core/testing';
import { AppAlert, Common } from './common';

describe('Common', () => {
  let service: Common;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(Common);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should emit alert details and map status codes to alert types', () => {
    const alerts: AppAlert[] = [];
    service.alert$.subscribe((alert) => alerts.push(alert));

    service.showAlert(204, 'Saved');
    service.showAlert(404, 'Not found');
    service.showAlert(500, 'Request failed');

    expect(alerts).toEqual([
      { id: 0, statusCode: 204, message: 'Saved', type: 'success' },
      { id: 1, statusCode: 404, message: 'Not found', type: 'warning' },
      { id: 2, statusCode: 500, message: 'Request failed', type: 'failure' },
    ]);
  });
});
