import { Component, OnInit, ViewChild, ElementRef, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { WeatherService, WeatherData, ForecastDay } from '../../services/weather.service';
import { TranslationService } from '../../services/translation.service';
import { TranslateService } from '@ngx-translate/core';

// Interface Parcelle définie localement
export interface Parcelle {
  id: string;
  name: string;
  cropName: string;
  area: number;
  soilType?: string;
}

@Component({
  selector: 'app-irrigation',
  templateUrl: './irrigation.page.html',
  styleUrls: ['./irrigation.page.scss'],
  standalone: false
})
export class IrrigationPage implements OnInit, OnDestroy {
  @ViewChild('soilMoistureChart') soilMoistureChartRef!: ElementRef;
  @ViewChild('temperatureChart') temperatureChartRef!: ElementRef;
  @ViewChild('airHumidityChart') airHumidityChartRef!: ElementRef;

  private soilMoistureChart!: Chart;
  private temperatureChart!: Chart;
  private airHumidityChart!: Chart;

  currentLang: string = 'fr';
  currentYear: number = new Date().getFullYear();
  activePage: string = 'irrigation';
  
  // PARCELLES
  parcelles: Parcelle[] = [];
  selectedParcelle: Parcelle | null = null;
  
  // DONNÉES CAPTEURS
  soilMoistureValue: number | null = null;
  temperatureValue: number | null = null;
  airHumidityValue: number | null = null;
  
  // Historique vide
  soilMoistureHistory: number[] = [];
  temperatureHistory: number[] = [];
  airHumidityHistory: number[] = [];
  
  // DÉCISION IA
  irrigationDecision: boolean | null = null;
  aiConfidence: number | null = null;
  lastDecisionTime: Date | null = null;
  
  alerts: any[] = [];
  
  // Données météo
  weatherData: WeatherData | null = null;
  forecastData: ForecastDay[] | null = null;
  
  // CHATBOT
  chatbotOpen: boolean = false;

  // Mapping des jours pour la traduction
  private dayKeys: string[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  constructor(
    private router: Router,
    private weatherService: WeatherService,
    private translationService: TranslationService,
    private translate: TranslateService,
    private cdr: ChangeDetectorRef
  ) {
    Chart.register(...registerables);
    this.currentLang = this.translationService.getCurrentLang();
  }

  ngOnInit() {
    this.getUserLocation();
    this.initEmptyCharts();
  }

  ngOnDestroy() {
    if (this.soilMoistureChart) this.soilMoistureChart.destroy();
    if (this.temperatureChart) this.temperatureChart.destroy();
    if (this.airHumidityChart) this.airHumidityChart.destroy();
  }

  // ============ MÉTHODE MANQUANTE AJOUTÉE ============
  onParcelleChange() {
    console.log('Parcelle changée:', this.selectedParcelle);
    // Pour l'instant, ne rien faire
    // Plus tard, vous mettrez à jour les données ici
  }

  // ============ GESTION DE LA LANGUE ============
  changeLanguage(lang: string): void {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
    this.cdr.detectChanges();
  }

  // ============ MÉTHODES POUR LE CHATBOT ============
  toggleChatbot(): void {
    this.chatbotOpen = !this.chatbotOpen;
    console.log('Chatbot toggled:', this.chatbotOpen);
  }

  onChatbotClose(): void {
    this.chatbotOpen = false;
    console.log('Chatbot closed');
  }

  // ============ TRADUCTION DES JOURS - SOLUTION ROBUSTE ============
  /**
   * Convertit une date en nom de jour traduit
   * Gère tous les formats de date possibles (Date, string, timestamp)
   * @param date - La date à convertir (Date, string, ou nombre)
   * @returns Le nom du jour traduit ou une chaîne vide si erreur
   */
  getTranslatedDay(date: any): string {
    try {
      // Cas 1: Date déjà valide
      if (date instanceof Date && !isNaN(date.getTime())) {
        const dayIndex = date.getDay();
        const dayKey = 'WEATHER.DAYS.' + this.dayKeys[dayIndex];
        return this.translate.instant(dayKey);
      }
      
      // Cas 2: Chaîne de caractères
      if (typeof date === 'string') {
        // Format ISO: "2026-03-02T12:00:00Z"
        if (date.includes('T')) {
          const parsedDate = new Date(date);
          if (!isNaN(parsedDate.getTime())) {
            const dayIndex = parsedDate.getDay();
            const dayKey = 'WEATHER.DAYS.' + this.dayKeys[dayIndex];
            return this.translate.instant(dayKey);
          }
        }
        
        // Format simple: "2026-03-02"
        if (date.match(/^\d{4}-\d{2}-\d{2}$/)) {
          const [year, month, day] = date.split('-').map(Number);
          const parsedDate = new Date(year, month - 1, day);
          if (!isNaN(parsedDate.getTime())) {
            const dayIndex = parsedDate.getDay();
            const dayKey = 'WEATHER.DAYS.' + this.dayKeys[dayIndex];
            return this.translate.instant(dayKey);
          }
        }
      }
      
      // Cas 3: Timestamp (nombre)
      if (typeof date === 'number') {
        const parsedDate = new Date(date);
        if (!isNaN(parsedDate.getTime())) {
          const dayIndex = parsedDate.getDay();
          const dayKey = 'WEATHER.DAYS.' + this.dayKeys[dayIndex];
          return this.translate.instant(dayKey);
        }
      }
      
      // Cas 4: Objet avec propriété date (ex: { date: "2026-03-02" })
      if (date && typeof date === 'object' && date.date) {
        return this.getTranslatedDay(date.date);
      }
      
      // Cas 5: Objet avec propriété dt (timestamp OpenWeather)
      if (date && typeof date === 'object' && date.dt) {
        const parsedDate = new Date(date.dt * 1000);
        if (!isNaN(parsedDate.getTime())) {
          const dayIndex = parsedDate.getDay();
          const dayKey = 'WEATHER.DAYS.' + this.dayKeys[dayIndex];
          return this.translate.instant(dayKey);
        }
      }
      
      // Si on arrive ici, la date n'a pas pu être interprétée
      console.warn('Format de date non reconnu:', date);
      return '';
      
    } catch (error) {
      console.error('Erreur dans getTranslatedDay:', error, date);
      return '';
    }
  }

  /**
   * Alternative plus simple si les données sont bien formatées
   * À utiliser si les dates sont toujours des objets Date valides
   */
  getTranslatedDaySimple(date: Date): string {
    try {
      const dayIndex = new Date(date).getDay();
      const dayKey = 'WEATHER.DAYS.' + this.dayKeys[dayIndex];
      return this.translate.instant(dayKey);
    } catch {
      return '';
    }
  }

  // ============ GESTION DE LA NAVIGATION ACTIVE ============
  isActive(page: string): boolean {
    return this.activePage === page;
  }

  // ============ GÉOLOCALISATION ============
  getUserLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          this.loadWeatherByCoords(lat, lon);
          this.loadForecastByCoords(lat, lon);
        },
        (error) => {
          console.log('Géolocalisation refusée, utilisation de Tunis');
          this.loadWeatherFallback();
          this.loadForecastFallback();
        }
      );
    } else {
      this.loadWeatherFallback();
      this.loadForecastFallback();
    }
  }

  loadWeatherByCoords(lat: number, lon: number) {
    this.weatherService.getWeatherByCoords(lat, lon).subscribe({
      next: (data: WeatherData) => {
        this.weatherData = data;
      },
      error: (error) => {
        console.error('Erreur météo:', error);
        this.loadWeatherFallback();
      }
    });
  }

  loadWeatherFallback() {
    this.weatherService.getWeatherFallback().subscribe({
      next: (data: WeatherData) => {
        this.weatherData = data;
      },
      error: (error) => {
        console.error('Erreur fallback:', error);
      }
    });
  }

  loadForecastByCoords(lat: number, lon: number) {
    this.weatherService.getForecastByCoords(lat, lon).subscribe({
      next: (data: ForecastDay[]) => {
        this.forecastData = data;
      },
      error: (error) => {
        console.error('Erreur prévisions:', error);
        this.loadForecastFallback();
      }
    });
  }

  loadForecastFallback() {
    this.weatherService.getForecastFallback().subscribe({
      next: (data: ForecastDay[]) => {
        this.forecastData = data;
      },
      error: (error) => {
        console.error('Erreur prévisions fallback:', error);
      }
    });
  }

  // ============ GRAPHIQUES VIDES ============
  initEmptyCharts() {
    for (let i = 0; i < 24; i++) {
      this.soilMoistureHistory.push(0);
      this.temperatureHistory.push(0);
      this.airHumidityHistory.push(0);
    }
    
    setTimeout(() => {
      this.createCharts();
    }, 100);
  }

  createCharts() {
    const labels = this.generateTimeLabels();
    
    if (this.soilMoistureChartRef?.nativeElement) {
      this.soilMoistureChart = new Chart(this.soilMoistureChartRef.nativeElement, {
        type: 'line',
        data: {
          labels: labels,
          datasets: [{
            data: this.soilMoistureHistory,
            borderColor: '#4caf50',
            backgroundColor: 'transparent',
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: { x: { display: false }, y: { display: false } }
        }
      });
    }

    if (this.temperatureChartRef?.nativeElement) {
      this.temperatureChart = new Chart(this.temperatureChartRef.nativeElement, {
        type: 'line',
        data: {
          labels: labels,
          datasets: [{
            data: this.temperatureHistory,
            borderColor: '#ff9800',
            backgroundColor: 'transparent',
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: { x: { display: false }, y: { display: false } }
        }
      });
    }

    if (this.airHumidityChartRef?.nativeElement) {
      this.airHumidityChart = new Chart(this.airHumidityChartRef.nativeElement, {
        type: 'line',
        data: {
          labels: labels,
          datasets: [{
            data: this.airHumidityHistory,
            borderColor: '#2196f3',
            backgroundColor: 'transparent',
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: { x: { display: false }, y: { display: false } }
        }
      });
    }
  }

  // ============ DÉCISION IA ============
  getIrrigationStateText(): string {
    if (this.irrigationDecision === null) return this.translate.instant('IRRIGATION.AI.WAITING');
    return this.irrigationDecision ? 
      this.translate.instant('IRRIGATION.AI.ACTIVE') : 
      this.translate.instant('IRRIGATION.AI.INACTIVE');
  }

  getDecisionExplanation(): string {
    return this.translate.instant('IRRIGATION.AI.NO_DATA');
  }

  // ============ ALERTES ============
  getAlertIcon(priority: string): string {
    switch(priority) {
      case 'danger': return 'fa-exclamation-circle';
      case 'warning': return 'fa-exclamation-triangle';
      case 'info': return 'fa-info-circle';
      default: return 'fa-info-circle';
    }
  }

  // ============ UTILITAIRES ============
  logout(event?: Event) {
    if (event) {
      event.preventDefault();
    }
    localStorage.removeItem('current_user');
    this.router.navigate(['/login']);
  }

  private generateTimeLabels(): string[] {
    const labels = [];
    for (let i = 23; i >= 0; i--) {
      labels.push(i + 'h');
    }
    return labels;
  }
}