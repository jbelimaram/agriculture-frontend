// src/app/services/weather.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

export interface WeatherData {
  temp: number;
  humidity: number;
  description: string;
  icon: string;
  wind: number;
  city: string;
}

export interface ForecastDay {
  date: Date;
  temp: number;
  icon: string;
  description: string;
}

@Injectable({
  providedIn: 'root'
})
export class WeatherService {
  private apiKey = 'd1a7be5bf70dc46506622a85d589d2f6';
  private apiUrl = 'https://api.openweathermap.org/data/2.5';

  constructor(private http: HttpClient) {}

  getWeatherByCoords(lat: number, lon: number): Observable<WeatherData> {
    return this.http.get(`${this.apiUrl}/weather`, {
      params: {
        lat: lat.toString(),
        lon: lon.toString(),
        appid: this.apiKey,
        units: 'metric',
        lang: 'fr'
      }
    }).pipe(
      map((response: any) => ({
        temp: Math.round(response.main.temp),
        humidity: response.main.humidity,
        description: response.weather[0].description,
        icon: response.weather[0].icon,
        wind: Math.round(response.wind.speed * 3.6),
        city: response.name
      }))
    );
  }

  getForecastByCoords(lat: number, lon: number): Observable<ForecastDay[]> {
    return this.http.get(`${this.apiUrl}/forecast`, {
      params: {
        lat: lat.toString(),
        lon: lon.toString(),
        appid: this.apiKey,
        units: 'metric',
        lang: 'fr'
        // SUPPRIME cnt: 5 - On veut toutes les prévisions pour les regrouper
      }
    }).pipe(
      map((response: any) => {
        // Regrouper les prévisions par jour
        const dailyMap = new Map<string, any>();
        
        response.list.forEach((item: any) => {
          const date = new Date(item.dt * 1000);
          const dateKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
          
          // Pour chaque jour, on prend la prévision de midi (ou la première disponible)
          if (!dailyMap.has(dateKey)) {
            dailyMap.set(dateKey, {
              date: new Date(dateKey),
              temp: Math.round(item.main.temp),
              icon: item.weather[0].icon,
              description: item.weather[0].description
            });
          } else if (date.getHours() === 12) {
            // Remplacer par la prévision de midi si disponible
            dailyMap.set(dateKey, {
              date: new Date(dateKey),
              temp: Math.round(item.main.temp),
              icon: item.weather[0].icon,
              description: item.weather[0].description
            });
          }
        });
        
        // Convertir la Map en tableau et prendre les 5 prochains jours
        // (en excluant aujourd'hui si on veut les 5 jours suivants)
        const today = new Date().toISOString().split('T')[0];
        const forecastDays = Array.from(dailyMap.values())
          .filter((day: any) => {
            const dayStr = day.date.toISOString().split('T')[0];
            return dayStr > today; // Exclure aujourd'hui
          })
          .slice(0, 5); // Prendre les 5 prochains jours
        
        return forecastDays;
      })
    );
  }

  getWeatherFallback(): Observable<WeatherData> {
    return this.http.get(`${this.apiUrl}/weather`, {
      params: {
        q: 'Tunis',
        appid: this.apiKey,
        units: 'metric',
        lang: 'fr'
      }
    }).pipe(
      map((response: any) => ({
        temp: Math.round(response.main.temp),
        humidity: response.main.humidity,
        description: response.weather[0].description,
        icon: response.weather[0].icon,
        wind: Math.round(response.wind.speed * 3.6),
        city: response.name
      }))
    );
  }

  getForecastFallback(): Observable<ForecastDay[]> {
    return this.http.get(`${this.apiUrl}/forecast`, {
      params: {
        q: 'Tunis',
        appid: this.apiKey,
        units: 'metric',
        lang: 'fr'
        // SUPPRIME cnt: 5
      }
    }).pipe(
      map((response: any) => {
        // Même logique de regroupement que ci-dessus
        const dailyMap = new Map<string, any>();
        
        response.list.forEach((item: any) => {
          const date = new Date(item.dt * 1000);
          const dateKey = date.toISOString().split('T')[0];
          
          if (!dailyMap.has(dateKey)) {
            dailyMap.set(dateKey, {
              date: new Date(dateKey),
              temp: Math.round(item.main.temp),
              icon: item.weather[0].icon,
              description: item.weather[0].description
            });
          } else if (date.getHours() === 12) {
            dailyMap.set(dateKey, {
              date: new Date(dateKey),
              temp: Math.round(item.main.temp),
              icon: item.weather[0].icon,
              description: item.weather[0].description
            });
          }
        });
        
        const today = new Date().toISOString().split('T')[0];
        const forecastDays = Array.from(dailyMap.values())
          .filter((day: any) => {
            const dayStr = day.date.toISOString().split('T')[0];
            return dayStr > today;
          })
          .slice(0, 5);
        
        return forecastDays;
      })
    );
  }
}