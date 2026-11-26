import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ChatApi {
  private readonly http = inject(HttpClient);

  sendMessage(message: string): Observable<string> {
    return this.http.get(`/api/${encodeURIComponent(message)}`, {
      responseType: 'text',
    });
  }

  uploadDocument(file: File): Observable<string> {
    const formData = new FormData();
    formData.append('file', file, file.name);

    return this.http.post('/api/document', formData, {
      responseType: 'text',
    });
  }
}
