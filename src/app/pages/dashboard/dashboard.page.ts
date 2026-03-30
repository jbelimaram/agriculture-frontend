import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { TranslationService } from '../../services/translation.service';
import { WeatherService, WeatherData } from '../../services/weather.service';
import { AuthService } from '../../services/auth.service';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface Parcelle {
  id: string;
  name: string;
  crop: string;  // Uniformiser avec cropName
  area: number;
  soilType?: string;
}

export interface FarmData {
  user_email: string;
  name: string;
  size: number;
  region: string;
  parcels: Parcelle[];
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
  
  // ========== PROPRIÉTÉS ADMIN ==========
  isAdmin: boolean = false;
  
  // ========== DONNÉES DE LA FERME ==========
  farmData: FarmData | null = null;
  selectedParcelle: Parcelle | null = null;
  farmName: string = '';
  farmRegion: string = '';
  farmSize: number = 0;
  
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

  // ========== ÉTAT DE CHARGEMENT ==========
  loading: boolean = true;
  farmNotFound: boolean = false;

  private weatherInterval: any;

  constructor(
    private router: Router,
    private translationService: TranslationService,
    private weatherService: WeatherService,
    private authService: AuthService,
    private http: HttpClient
  ) {
    this.currentLang = this.translationService.getCurrentLang();
  }

  // ========== CYCLE DE VIE ==========
  ngOnInit(): void {
    this.loadUserData();
  }

  ngOnDestroy(): void {
    if (this.weatherInterval) clearInterval(this.weatherInterval);
  }

  // ========== CHANGEMENT DE LANGUE ==========
  changeLanguage(lang: string): void {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
  }

  // ========== CHARGEMENT DES DONNÉES ==========
  private async loadUserData(): Promise<void> {
    this.loading = true;
    
    try {
      const userData = sessionStorage.getItem('current_user');
      if (!userData) {
        this.router.navigate(['/login']);
        return;
      }

      const user = JSON.parse(userData);
      this.userEmail = user.email;
      
      // Traitement du nom d'utilisateur
      if (user.name) {
        this.userName = user.name;
        this.displayName = this.cleanName(user.name);
      } else if (user.username) {
        this.userName = user.username;
        this.displayName = this.cleanName(user.username);
      } else if (this.userEmail) {
        const emailParts = this.userEmail.split('@');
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

      // Charger les données de la ferme
      await this.loadFarmData();
      
      // Vérifier le statut admin
      this.checkAdminStatus(user);
      
      // Charger les autres données
      this.getLocationAndWeather();
      this.startWeatherUpdates();
      this.loadNotifications();
      this.loadMetricsData();
      
    } catch (error) {
      console.error('Erreur lors du chargement des données:', error);
    } finally {
      this.loading = false;
    }
  }

  private async loadFarmData(): Promise<void> {
    try {
      // Appel à l'API pour récupérer les données de la ferme
      const response = await firstValueFrom(
        this.http.get<FarmData>(`http://127.0.0.1:8000/farm/${this.userEmail}`)
      );
      
      if (response) {
        this.farmData = response;
        this.farmName = response.name;
        this.farmRegion = response.region;
        this.farmSize = response.size;
        
        // Charger la parcelle active
        this.loadActiveParcelle();
        
        // Si aucune parcelle active n'est définie, prendre la première
        if (!this.selectedParcelle && response.parcels && response.parcels.length > 0) {
          this.selectedParcelle = response.parcels[0];
          sessionStorage.setItem('active_parcelle', JSON.stringify(this.selectedParcelle));
        }
        
        this.farmNotFound = false;
        console.log('✅ Données de la ferme chargées:', response);
      } else {
        this.farmNotFound = true;
      }
    } catch (error) {
      console.error('❌ Erreur lors du chargement de la ferme:', error);
      this.farmNotFound = true;
    }
  }

  private loadActiveParcelle(): void {
    const savedParcelle = sessionStorage.getItem('active_parcelle');
    if (savedParcelle && this.farmData) {
      const parsed = JSON.parse(savedParcelle);
      // Vérifier que la parcelle appartient toujours à la ferme
      const exists = this.farmData.parcels?.some(p => p.id === parsed.id);
      if (exists) {
        this.selectedParcelle = parsed;
      } else if (this.farmData.parcels && this.farmData.parcels.length > 0) {
        this.selectedParcelle = this.farmData.parcels[0];
      }
    } else if (this.farmData?.parcels && this.farmData.parcels.length > 0) {
      this.selectedParcelle = this.farmData.parcels[0];
    }
  }

  private checkAdminStatus(user: any): void {
    // Vérifier si l'utilisateur est admin (vous pouvez adapter cette logique)
    this.isAdmin = user.email === 'admin@example.com' || user.role === 'admin';
    console.log('👑 Admin status:', this.isAdmin);
  }

  private loadMetricsData(): void {
    // Simuler des données métriques (à remplacer par de vraies données API)
    this.soilMoisture = 65;
    this.temperature = 24;
    this.airHumidity = 70;
    this.irrigationDecision = false;
    this.aiConfidence = 85;
    this.lastDecisionTime = new Date();
    
    // Simuler des données de santé des plantes
    this.diseaseAnalysesCount = 12;
    this.diseasesDetectedCount = 2;
    this.healthyPlantsCount = 10;
    this.totalPlantsCount = 12;
  }

  private cleanName(name: string): string {
    return name.replace(/[0-9]/g, '');
  }

  private loadNotifications(): void {
    // Simuler des notifications (à remplacer par de vraies données)
    this.notifications = [];
    this.unreadNotifications = this.notifications.filter(n => !n.read).length;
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
    return this.irrigationDecision ? 'fas fa-toggle-on' : 'fas fa-toggle-off';
  }
get hasMultipleParcelles(): boolean {
  return this.farmData?.parcels ? this.farmData.parcels.length > 1 : false;
}
// Méthode pour traduire les types de sol
getTranslatedSoilType(soilType: string): string {
  const soilTypes: {[key: string]: string} = {
    'clay': 'Argileux',
    'sandy': 'Sableux',
    'loamy': 'Limoneux',
    'silty': 'Limoneux fin',
    'peaty': 'Tourbeux',
    'chalky': 'Calcaire',
    'rocky': 'Rocheux'
  };
  
  // Retourne la traduction ou la valeur originale si non trouvée
  return soilTypes[soilType] || soilType;
}
  getIrrigationStateText(): string {
    return this.irrigationDecision ? 'Arrosage recommandé' : 'Pas d\'arrosage nécessaire';
  }

  getDecisionExplanation(): string {
    if (this.irrigationDecision) {
      return `L'IA recommande l'arrosage car l'humidité du sol (${this.soilMoisture}%) est inférieure au seuil optimal pour ${this.selectedParcelle?.crop || 'vos cultures'}.`;
    } else {
      return `L'IA ne recommande pas l'arrosage pour le moment. L'humidité du sol (${this.soilMoisture}%) est suffisante.`;
    }
  }

  getMoistureStatus(): string {
    if (this.soilMoisture < 30) return 'warning';
    if (this.soilMoisture < 50) return 'medium';
    if (this.soilMoisture < 70) return 'good';
    return 'excellent';
  }

  getMoistureStatusText(): string {
    const status = this.getMoistureStatus();
    const statusMap: {[key: string]: string} = {
      'warning': 'Critique - Arrosage nécessaire',
      'medium': 'Faible - Surveiller',
      'good': 'Optimal',
      'excellent': 'Excellent - Trop humide'
    };
    return statusMap[status] || 'Inconnu';
  }

  getTemperatureStatus(): string {
    if (this.temperature < 5) return 'freezing';
    if (this.temperature < 15) return 'cold';
    if (this.temperature < 25) return 'moderate';
    if (this.temperature < 35) return 'warm';
    return 'hot';
  }

  getTemperatureStatusText(): string {
    const status = this.getTemperatureStatus();
    const statusMap: {[key: string]: string} = {
      'freezing': 'Gel - Risque élevé',
      'cold': 'Froid - Surveiller',
      'moderate': 'Modéré - Optimal',
      'warm': 'Chaud - Attention',
      'hot': 'Canicule - Risque'
    };
    return statusMap[status] || 'Inconnu';
  }

  getHumidityStatusText(): string {
    if (this.airHumidity < 30) return 'Sec - Risque de déshydratation';
    if (this.airHumidity < 50) return 'Modéré - Optimal';
    if (this.airHumidity < 70) return 'Humide - Surveiller maladies';
    return 'Très humide - Risque élevé de maladies';
  }

  // ========== CHANGEMENT DE PARCELLE ==========
  changeParcelle(parcelle: Parcelle): void {
    this.selectedParcelle = parcelle;
    sessionStorage.setItem('active_parcelle', JSON.stringify(parcelle));
    // Recharger les données spécifiques à la parcelle
    this.loadMetricsData();
  }

  // ========== NAVIGATION ==========
  goToIrrigation(): void { this.router.navigate(['/irrigation']); }
  goToDiseases(): void { this.router.navigate(['/diseases']); }
  goToRendement(): void { this.router.navigate(['/rendement']); }
  viewAllAlerts(): void { this.router.navigate(['/alerts']); }
  
  goToFarmSetup(): void {
    this.router.navigate(['/farm-setup']);
  }

  logout(): void {
    this.authService.logout();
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