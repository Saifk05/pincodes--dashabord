import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SheetService {

  private apiURL = 'https://script.google.com/macros/s/AKfycby-ftTeH-aMWcOKQP-ykjhpgPVfXfwzva_CgtKwIWqkpgItiCO9wKvf8c271CQyVfV2tg/exec';

  constructor(private http: HttpClient) {}

  /** Fetch all pincodes instantly */
  fetchPincodes(): Observable<any> {
    const params = new HttpParams().set('mode', 'pincodes');
    return this.http.get<any>(this.apiURL, { params });
  }

  /** Fetch paginated main data */
  fetchPage(page: number = 1, limit: number = 500): Observable<any> {
    const params = new HttpParams()
      .set('page', page)
      .set('limit', limit);

    return this.http.get<any>(this.apiURL, { params });
  }

  /** Filtered fetch (no pagination) */
  fetchFiltered(startCode?: string, endCode?: string): Observable<any> {
    let params = new HttpParams();

    if (startCode) params = params.set('start_area_code', startCode);
    if (endCode) params = params.set('end_area_code', endCode);

    return this.http.get<any>(this.apiURL, { params });
  }
}
