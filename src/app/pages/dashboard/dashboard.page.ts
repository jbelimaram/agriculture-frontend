import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { TranslationService } from '../../services/translation.service';
import { WeatherService, WeatherData } from '../../services/weather.service';

export interface Parcelle {
  id: string;
  name: string;
  cropName: string;
  area: number;
  soilType?: string;
}

export interface FarmLocation {
  name: string;
  size: number;
  region: string;
  regionName: string;
  latitude: number;
  longitude: number;
  address: string;
  parcels: any[];
  setupDate: string;
}

export interface Notification {
  id: number;
  message: string;
  time: Date;
  icon: string;
  read: boolean;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss'],
  standalone: false
})
export class DashboardPage implements OnInit, OnDestroy {
  // ========== PROPRIÉTÉS ==========
  currentLang: string = 'fr';
  userName: string = '';
  displayName: string = '';
  userEmail: string = '';
  
  // ========== PARCELLE ACTIVE ==========
  selectedParcelle: Parcelle | null = null;
  
  // ========== INFORMATIONS FERME ==========
  farmLocation: FarmLocation | null = null;
  
  // Météo
  weatherData: WeatherData | null = null;
  
  // Métriques
  soilMoisture: number = 0;
  temperature: number = 0;
  airHumidity: number = 0;
  lastUpdate: Date = new Date();
  
  // Irrigation IA
  irrigationDecision: boolean = false;
  aiConfidence: number = 0;
  lastDecisionTime: Date = new Date();
  
  // Notifications
  unreadNotifications: number = 0;
  notifications: Notification[] = [];
  
  // Santé des plantes
  diseaseAnalysesCount: number = 0;
  diseasesDetectedCount: number = 0;
  healthyPlantsCount: number = 0;
  totalPlantsCount: number = 0;
  
  // Dates
  lastHarvestDate: Date = new Date();
  currentDate: Date = new Date();

  // ========== CHATBOT ==========
  chatbotOpen: boolean = false;

  // ========== GESTION ERREUR GÉOLOCALISATION ==========
  locationPermissionBlocked: boolean = false;
  locationErrorMessage: string = '';

  // Mapping des régions pour obtenir les noms
  regionNames: { [key: string]: string } = {
    'tunis': 'Tunis',
    'ariana': 'Ariana',
    'ben_arous': 'Ben Arous',
    'manouba': 'Manouba',
    'nabeul': 'Nabeul',
    'zaghouan': 'Zaghouan',
    'bizerte': 'Bizerte',
    'beja': 'Béja',
    'jendouba': 'Jendouba',
    'kef': 'Le Kef',
    'siliana': 'Siliana',
    'sousse': 'Sousse',
    'monastir': 'Monastir',
    'mahdia': 'Mahdia',
    'sfax': 'Sfax',
    'kairouan': 'Kairouan',
    'kasserine': 'Kasserine',
    'sidi_bouzid': 'Sidi Bouzid',
    'gabes': 'Gabès',
    'medenine': 'Médenine',
    'tataouine': 'Tataouine',
    'gafsa': 'Gafsa',
    'tozeur': 'Tozeur',
    'kebili': 'Kébili'
  };

  private weatherInterval: any;

  constructor(
    private router: Router,
    private translationService: TranslationService,
    private weatherService: WeatherService
  ) {
    this.currentLang = this.translationService.getCurrentLang();
  }

  // ========== CYCLE DE VIE ==========
  ngOnInit(): void {
    this.loadUserData();
    this.loadFarmData();
    this.loadActiveParcelle();
    this.getLocationAndWeather();
    this.startWeatherUpdates();
    this.loadNotifications();
  }

  ngOnDestroy(): void {
    if (this.weatherInterval) clearInterval(this.weatherInterval);
  }

  // ========== LANGUE ==========
  changeLanguage(lang: string): void {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
  }

  // ========== CHARGEMENT DES DONNÉES ==========
  private loadUserData(): void {
    const userData = localStorage.getItem('current_user');
    if (userData) {
      const user = JSON.parse(userData);
      
      this.userEmail = user.email || '';
      
      if (user.name) {
        this.userName = user.name;
        this.displayName = this.cleanName(user.name);
      } else if (user.email) {
        const emailParts = user.email.split('@');
        if (emailParts.length > 0) {
          let nameFromEmail = emailParts[0].replace(/[0-9]/g, '');
          nameFromEmail = nameFromEmail.replace(/[._]/g, ' ');
          nameFromEmail = nameFromEmail.replace(/\s+/g, ' ').trim();
          
          if (nameFromEmail.length > 0) {
            this.displayName = nameFromEmail.split(' ')
              .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
              .join(' ');
          } else {
            this.displayName = 'Agriculteur';
          }
          this.userName = this.displayName;
        }
      } else {
        this.userName = 'Agriculteur';
        this.displayName = 'Agriculteur';
      }
    } else {
      this.router.navigate(['/login']);
    }
  }

  // Charger les données de la ferme depuis localStorage
  private loadFarmData(): void {
    const userEmail = localStorage.getItem('current_user_email');
    if (!userEmail) return;
    
    const farmConfig = localStorage.getItem('farm_' + userEmail);
    if (farmConfig) {
      const farm = JSON.parse(farmConfig);
      
      // Ajouter le nom de la région
      const regionName = this.regionNames[farm.region] || farm.region;
      
      this.farmLocation = {
        name: farm.name || 'Ferme sans nom',
        size: farm.size || 0,
        region: farm.region,
        regionName: regionName,
        latitude: farm.latitude,
        longitude: farm.longitude,
        address: farm.address,
        parcels: farm.parcels || [],
        setupDate: farm.setupDate
      };
      
      console.log('🏡 Données ferme chargées:', this.farmLocation);
    }
  }

  private cleanName(name: string): string {
    return name.replace(/[0-9]/g, '');
  }

  private loadNotifications(): void {
    this.notifications = [];
    this.unreadNotifications = this.notifications.filter(n => !n.read).length;
  }

  private loadActiveParcelle(): void {
    const savedParcelle = localStorage.getItem('active_parcelle');
    if (savedParcelle) {
      this.selectedParcelle = JSON.parse(savedParcelle);
    } else if (this.farmLocation?.parcels && this.farmLocation.parcels.length > 0) {
      // Si aucune parcelle active mais que des parcelles existent, prendre la première
      this.selectedParcelle = this.farmLocation.parcels[0];
    }
  }

  // ========== MÉTÉO ==========
  private getLocationAndWeather(): void {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          this.locationPermissionBlocked = false;
          this.loadWeatherByCoords(position.coords.latitude, position.coords.longitude);
        },
        (error) => {
          console.log('Erreur de géolocalisation:', error);
          this.locationPermissionBlocked = true;
          
          if (error.code === 1) {
            this.locationErrorMessage = 'Permission de localisation refusée.';
          } else if (error.code === 2) {
            this.locationErrorMessage = 'Position non disponible.';
          } else if (error.code === 3) {
            this.locationErrorMessage = 'Délai de localisation dépassé.';
          }
          
          this.loadWeatherFallback();
        },
        { 
          timeout: 10000, 
          enableHighAccuracy: true,
          maximumAge: 0
        }
      );
    } else {
      this.locationPermissionBlocked = true;
      this.locationErrorMessage = 'Géolocalisation non supportée.';
      this.loadWeatherFallback();
    }
  }

  retryLocationPermission(): void {
    this.locationPermissionBlocked = false;
    this.getLocationAndWeather();
  }

  private loadWeatherByCoords(lat: number, lon: number): void {
    this.weatherService.getWeatherByCoords(lat, lon).subscribe({
      next: (data) => {
        this.weatherData = data;
        console.log('Données météo reçues:', data);
      },
      error: (err) => {
        console.error('Erreur météo:', err);
        this.loadWeatherFallback();
      }
    });
  }

  private loadWeatherFallback(): void {
    this.weatherService.getWeatherFallback().subscribe({
      next: (data) => {
        this.weatherData = data;
        console.log('Données météo de fallback:', data);
      },
      error: (err) => {
        console.error('Erreur fallback météo:', err);
      }
    });
  }

  private startWeatherUpdates(): void {
    this.weatherInterval = setInterval(() => this.getLocationAndWeather(), 600000);
  }

  // ========== MÉTHODES UTILITAIRES ==========
  getIrrigationIcon(): string {
    return 'fas fa-toggle-off';
  }

  getIrrigationStateText(): string {
    return '';
  }

  getDecisionExplanation(): string {
    return '';
  }

  getMoistureStatus(): string {
    return '';
  }

  getMoistureStatusText(): string {
    return '';
  }

  getTemperatureStatus(): string {
    return '';
  }

  getTemperatureStatusText(): string {
    return '';
  }

  getHumidityStatusText(): string {
    return '';
  }

  // ========== NAVIGATION ==========
  goToIrrigation(): void { this.router.navigate(['/irrigation']); }
  goToDiseases(): void { this.router.navigate(['/diseases']); }
  goToRendement(): void { this.router.navigate(['/rendement']); }
  goToAdmin(): void { this.router.navigate(['/admin']); }
  viewAllAlerts(): void { this.router.navigate(['/alerts']); }

  logout(): void {
    localStorage.removeItem('current_user');
    localStorage.removeItem('current_user_email');
    this.router.navigate(['/login']);
  }

  // ========== NOTIFICATIONS ==========
  toggleNotifications(): void { 
    this.unreadNotifications = 0; 
    this.notifications.forEach(n => n.read = true);
  }

  // ========== CHATBOT ==========
  toggleChatbot(): void { this.chatbotOpen = !this.chatbotOpen; }
  onChatbotClose(): void { this.chatbotOpen = false; }
}