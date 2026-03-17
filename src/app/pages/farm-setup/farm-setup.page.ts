import { Component, OnInit, ViewChild, ElementRef, AfterViewInit, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { ToastController, LoadingController } from '@ionic/angular';
import { Geolocation } from '@capacitor/geolocation';
import { TranslationService } from '../../services/translation.service';
import { TranslateService } from '@ngx-translate/core';

declare var L: any;

@Component({
  selector: 'app-farm-setup',
  templateUrl: './farm-setup.page.html',
  styleUrls: ['./farm-setup.page.scss'],
  standalone: false
})
export class FarmSetupPage implements OnInit, AfterViewInit {
  @ViewChild('mapContainer') mapContainer!: ElementRef;

  // Langue courante
  currentLang: string = 'fr';

  // Configuration des étapes
  currentStep = 1;
  totalSteps = 5;
  progressWidth = '20%';
  acceptedTerms = false;
  showThirdParcel = false;
  isSatelliteView = false;

  // Données de la ferme (AVEC latitude, longitude et address)
  farmData = {
    name: '',
    size: null as number | null,
    region: '',
    latitude: null as number | null,
    longitude: null as number | null,
    address: '',
    parcels: [
      { id: 'P1', name: '', area: null as number | null, soilType: '', irrigationType: '', crop: '' },
      { id: 'P2', name: '', area: null as number | null, soilType: '', irrigationType: '', crop: '' },
      { id: 'P3', name: '', area: null as number | null, soilType: '', irrigationType: '', crop: '' }
    ]
  };

  // Pour le géocoding
  suggestions: any[] = [];
  searchTimeout: any;

  // Régions tunisiennes
  tunisianRegions = [
    { value: 'tunis', name: 'Tunis' },
    { value: 'ariana', name: 'Ariana' },
    { value: 'ben_arous', name: 'Ben Arous' },
    { value: 'manouba', name: 'Manouba' },
    { value: 'nabeul', name: 'Nabeul' },
    { value: 'zaghouan', name: 'Zaghouan' },
    { value: 'bizerte', name: 'Bizerte' },
    { value: 'beja', name: 'Béja' },
    { value: 'jendouba', name: 'Jendouba' },
    { value: 'kef', name: 'Le Kef' },
    { value: 'siliana', name: 'Siliana' },
    { value: 'sousse', name: 'Sousse' },
    { value: 'monastir', name: 'Monastir' },
    { value: 'mahdia', name: 'Mahdia' },
    { value: 'sfax', name: 'Sfax' },
    { value: 'kairouan', name: 'Kairouan' },
    { value: 'kasserine', name: 'Kasserine' },
    { value: 'sidi_bouzid', name: 'Sidi Bouzid' },
    { value: 'gabes', name: 'Gabès' },
    { value: 'medenine', name: 'Médenine' },
    { value: 'tataouine', name: 'Tataouine' },
    { value: 'gafsa', name: 'Gafsa' },
    { value: 'tozeur', name: 'Tozeur' },
    { value: 'kebili', name: 'Kébili' }
  ];

  // Variables pour la carte
  private map: any;
  private isMapInitialized = false;
  private currentMarker: any;
  private baseLayer: any;
  private satelliteLayer: any;

  constructor(
    private router: Router,
    private toastController: ToastController,
    private loadingController: LoadingController,
    private translationService: TranslationService,
    private translate: TranslateService,
    private cdr: ChangeDetectorRef
  ) {
    this.currentLang = this.translationService.getCurrentLang();
  }

  ngOnInit() {
    console.log('=== FARM-SETUP INITIALISÉ ===');
    
    const userEmail = localStorage.getItem('current_user_email');
    if (!userEmail) {
      this.showNotification('FARM_SETUP.ERRORS.LOGIN_REQUIRED', 'error');
      this.router.navigate(['/login']);
      return;
    }
    
    const farmConfig = localStorage.getItem('farm_' + userEmail) || 
                      localStorage.getItem('farmConfiguration');
    if (farmConfig) {
      this.router.navigate(['/dashboard']);
      return;
    }
    
    this.updateProgressBar();
  }

  ngAfterViewInit() {
    setTimeout(() => {
      this.initMap();
    }, 800);
  }

  // ========== GESTION DE LA LANGUE ==========
  changeLanguage(lang: string): void {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
    this.cdr.detectChanges();
  }

  getCurrentLang(): string {
    return this.currentLang;
  }

  // ========== GESTION DES ÉTAPES ==========
  nextStep() {
    if (this.validateStep(this.currentStep)) {
      this.currentStep++;
      this.updateForm();
    }
  }

  prevStep() {
    this.currentStep--;
    this.updateForm();
  }

  updateForm() {
    this.updateProgressBar();
    if (this.currentStep === this.totalSteps) {
      this.prepareSummary();
    }
  }

  updateProgressBar() {
    const progress = ((this.currentStep - 1) / (this.totalSteps - 1)) * 100;
    this.progressWidth = `${progress}%`;
  }

  // ========== VALIDATION ==========
  validateStep(step: number): boolean {
    let isValid = true;
    let errorKey = '';
    
    switch(step) {
      case 1:
        if (!this.farmData.name?.trim()) {
          errorKey = 'FARM_SETUP.ERRORS.NAME_REQUIRED';
          isValid = false;
        } else if (this.farmData.size === null || this.farmData.size === undefined) {
          errorKey = 'FARM_SETUP.ERRORS.SIZE_REQUIRED';
          isValid = false;
        } else if (this.farmData.size <= 0) {
          errorKey = 'FARM_SETUP.ERRORS.SIZE_POSITIVE';
          isValid = false;
        }
        break;
        
      case 2:
        if (!this.farmData.region) {
          errorKey = 'FARM_SETUP.ERRORS.REGION_REQUIRED';
          isValid = false;
        } else if (!this.farmData.latitude || !this.farmData.longitude) {
          errorKey = 'FARM_SETUP.ERRORS.LOCATION_REQUIRED';
          isValid = false;
        }
        break;
        
      case 3:
        errorKey = this.validateAllParcels();
        if (errorKey) isValid = false;
        break;
        
      case 4:
        errorKey = this.validateCropsForAllParcels();
        if (errorKey) isValid = false;
        break;
        
      case 5:
        if (!this.acceptedTerms) {
          errorKey = 'FARM_SETUP.ERRORS.TERMS_REQUIRED';
          isValid = false;
        }
        break;
    }
    
    if (!isValid && errorKey) {
      this.showNotification(errorKey, 'error');
    }
    
    return isValid;
  }

  validateAllParcels(): string {
    // Parcelle 1
    if (!this.farmData.parcels[0].name?.trim()) {
      return 'FARM_SETUP.ERRORS.PARCEL1_NAME_REQUIRED';
    }
    if (this.farmData.parcels[0].area === null || this.farmData.parcels[0].area === undefined) {
      return 'FARM_SETUP.ERRORS.PARCEL1_AREA_REQUIRED';
    }
    if (this.farmData.parcels[0].area <= 0) {
      return 'FARM_SETUP.ERRORS.PARCEL1_AREA_POSITIVE';
    }
    if (!this.farmData.parcels[0].soilType) {
      return 'FARM_SETUP.ERRORS.PARCEL1_SOIL_REQUIRED';
    }
    if (!this.farmData.parcels[0].irrigationType) {
      return 'FARM_SETUP.ERRORS.PARCEL1_IRRIGATION_REQUIRED';
    }
    
    // Parcelles 2 et 3
    for (let i = 1; i <= 2; i++) {
      const parcel = this.farmData.parcels[i];
      const hasName = parcel.name?.trim();
      const hasArea = parcel.area !== null && parcel.area !== undefined;
      const hasSoil = parcel.soilType !== '';
      const hasIrrigation = parcel.irrigationType !== '';
      
      if (hasName || hasArea || hasSoil || hasIrrigation) {
        if (!hasName) return `FARM_SETUP.ERRORS.PARCEL${i+1}_NAME_MISSING`;
        if (!hasArea) return `FARM_SETUP.ERRORS.PARCEL${i+1}_AREA_MISSING`;
        if (parcel.area! <= 0) return `FARM_SETUP.ERRORS.PARCEL${i+1}_AREA_POSITIVE`;
        if (!hasSoil) return `FARM_SETUP.ERRORS.PARCEL${i+1}_SOIL_REQUIRED`;
        if (!hasIrrigation) return `FARM_SETUP.ERRORS.PARCEL${i+1}_IRRIGATION_REQUIRED`;
      }
    }
    
    return '';
  }

  validateCropsForAllParcels(): string {
    for (let i = 0; i < 3; i++) {
      if (this.isParcelConfigured(i) && !this.farmData.parcels[i].crop) {
        return 'FARM_SETUP.ERRORS.CROP_REQUIRED';
      }
    }
    return '';
  }

  isParcelConfigured(index: number): boolean {
    const parcel = this.farmData.parcels[index];
    return !!parcel.name?.trim() && 
           parcel.area !== null && 
           parcel.area !== undefined && 
           parcel.area > 0 &&
           !!parcel.soilType &&
           !!parcel.irrigationType;
  }

  // ========== GESTION DES PARCELLES ==========
  addThirdParcel() {
    this.showThirdParcel = true;
  }

  selectCropForParcel(parcelIndex: number, crop: string) {
    this.farmData.parcels[parcelIndex].crop = crop;
  }

  // ========== GESTION DE LA CARTE ==========
  initMap() {
    if (typeof L === 'undefined') {
      this.loadLeaflet();
      return;
    }
    
    setTimeout(() => {
      const mapElement = document.getElementById('farm-map');
      if (!mapElement) return;
      
      mapElement.style.height = '400px';
      mapElement.style.width = '100%';
      mapElement.style.minHeight = '400px';
      
      try {
        this.map = L.map('farm-map', {
          center: [34, 9],
          zoom: 7,
          zoomControl: true
        });
        
        this.baseLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap',
          maxZoom: 19
        }).addTo(this.map);
        
        this.satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
          attribution: 'Esri, DigitalGlobe, GeoEye',
          maxZoom: 19
        });
        
        this.isMapInitialized = true;
        
        // Configuration du clic sur la carte
        this.setupMapClick();
        
        // Marqueur par défaut
        this.currentMarker = L.marker([36.8, 10.17])
          .addTo(this.map)
          .bindPopup('Position par défaut')
          .openPopup();
          
        setTimeout(() => {
          this.map.invalidateSize();
        }, 300);
        
      } catch (error) {
        console.error('Erreur carte:', error);
      }
    }, 100);
  }

  // Configuration du clic sur la carte (MODIFIÉ - sans "Votre ferme")
  setupMapClick() {
    this.map.on('click', (e: any) => {
      const lat = e.latlng.lat;
      const lng = e.latlng.lng;
      
      // Supprimer l'ancien marqueur
      if (this.currentMarker) {
        this.map.removeLayer(this.currentMarker);
      }
      
      // Ajouter un nouveau marqueur SANS TEXTE "Votre ferme"
      this.currentMarker = L.marker([lat, lng])
        .addTo(this.map)
        .bindPopup(`
          Lat: ${lat.toFixed(4)}°<br>
          Long: ${lng.toFixed(4)}°
        `)
        .openPopup();
      
      // Sauvegarder les coordonnées
      this.farmData.latitude = lat;
      this.farmData.longitude = lng;
      
      // Faire un reverse geocoding pour obtenir l'adresse
      this.reverseGeocode(lat, lng);
    });
  }

  // Géocoding (recherche d'adresse) - AVEC CODE PAYS TN
  async geocodeAndCenter(query: string) {
    if (!query.trim()) return;
    
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=tn&limit=5`;
      const response = await fetch(url, {
        headers: {
          'Accept-Language': 'fr'
        }
      });
      const data = await response.json();
      
      if (data && data.length > 0) {
        const first = data[0];
        const lat = parseFloat(first.lat);
        const lon = parseFloat(first.lon);
        
        // Centrer la carte
        this.map.setView([lat, lon], 15);
        
        // Mettre à jour le marqueur
        if (this.currentMarker) {
          this.map.removeLayer(this.currentMarker);
        }
        
        this.currentMarker = L.marker([lat, lon])
          .addTo(this.map)
          .bindPopup(`
            Lat: ${lat.toFixed(4)}°<br>
            Long: ${lon.toFixed(4)}°
          `)
          .openPopup();
        
        // Sauvegarder les coordonnées
        this.farmData.latitude = lat;
        this.farmData.longitude = lon;
        this.farmData.address = first.display_name;
        
        // Fermer les suggestions
        this.suggestions = [];
        
        this.showNotification('Localisation trouvée!', 'success');
      } else {
        this.showNotification('Aucun résultat trouvé en Tunisie', 'error');
      }
    } catch (error) {
      console.error('Erreur géocoding:', error);
      this.showNotification('Erreur de recherche', 'error');
    }
  }

  // Reverse geocoding (coordonnées → adresse)
  async reverseGeocode(lat: number, lon: number) {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&countrycodes=tn`;
      const response = await fetch(url, {
        headers: {
          'Accept-Language': 'fr'
        }
      });
      const data = await response.json();
      
      if (data && data.display_name) {
        this.farmData.address = data.display_name;
      }
    } catch (error) {
      console.error('Erreur reverse geocoding:', error);
    }
  }

  // Recherche en temps réel (autocomplétion)
  async onSearchInput(query: string) {
    if (this.searchTimeout) {
      clearTimeout(this.searchTimeout);
    }
    
    if (query.length < 3) {
      this.suggestions = [];
      return;
    }
    
    this.searchTimeout = setTimeout(async () => {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=tn&limit=5`;
        const response = await fetch(url, {
          headers: {
            'Accept-Language': 'fr'
          }
        });
        this.suggestions = await response.json();
        this.cdr.detectChanges();
      } catch (error) {
        console.error('Erreur autocomplétion:', error);
      }
    }, 500);
  }

  // Sélection d'une suggestion
  selectSuggestion(suggestion: any) {
    this.geocodeAndCenter(suggestion.display_name);
    this.suggestions = [];
  }

  loadLeaflet() {
    if (!document.querySelector('link[href*="leaflet"]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    
    if (!document.querySelector('script[src*="leaflet"]')) {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = () => setTimeout(() => this.initMap(), 500);
      document.head.appendChild(script);
    }
  }

  async locateMe() {
    try {
      const loadingMessage = this.translate.instant('FARM_SETUP.LOCATION.LOCATING');
      const loading = await this.loadingController.create({
        message: loadingMessage,
        duration: 3000
      });
      await loading.present();
      
      const coordinates = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000
      });
      
      await loading.dismiss();
      
      const lat = coordinates.coords.latitude;
      const lng = coordinates.coords.longitude;
      
      if (this.map) {
        this.map.setView([lat, lng], 15);
        
        if (this.currentMarker) {
          this.map.removeLayer(this.currentMarker);
        }
        
        this.currentMarker = L.marker([lat, lng])
          .addTo(this.map)
          .bindPopup(`
            Lat: ${lat.toFixed(4)}°<br>
            Long: ${lng.toFixed(4)}°
          `)
          .openPopup();
        
        this.farmData.latitude = lat;
        this.farmData.longitude = lng;
        this.reverseGeocode(lat, lng);
        
        this.showNotification('FARM_SETUP.SUCCESS.LOCATION_FOUND', 'success');
      }
      
    } catch (error: any) {
      this.showNotification('FARM_SETUP.ERRORS.LOCATION_FAILED', 'error');
      
      if (this.map) {
        this.map.setView([36.8, 10.17], 10);
      }
    }
  }

  toggleSatellite() {
    if (!this.map || !this.isMapInitialized) return;
    
    this.isSatelliteView = !this.isSatelliteView;
    
    if (this.isSatelliteView) {
      this.map.removeLayer(this.baseLayer);
      this.satelliteLayer.addTo(this.map);
    } else {
      this.map.removeLayer(this.satelliteLayer);
      this.baseLayer.addTo(this.map);
    }
    
    setTimeout(() => {
      this.map.invalidateSize();
    }, 100);
  }

  // ========== SOUMISSION ==========
  async submitForm() {
    if (!this.validateStep(this.currentStep)) return;

    const loadingMessage = this.translate.instant('FARM_SETUP.CONFIGURING');
    const loading = await this.loadingController.create({
      message: loadingMessage,
      duration: 1500
    });
    await loading.present();

    try {
      const userEmail = localStorage.getItem('current_user_email');
      if (!userEmail) throw new Error('Utilisateur non connecté');
      
      const activeParcels = this.farmData.parcels.filter((p, i) => 
        this.isParcelConfigured(i)
      );
      
      const farmConfig = {
        ...this.farmData,
        parcels: activeParcels,
        userEmail: userEmail,
        setupDate: new Date().toISOString(),
        configured: true
      };
      
      localStorage.setItem('farm_' + userEmail, JSON.stringify(farmConfig));
      localStorage.setItem('farmConfiguration', JSON.stringify(farmConfig));
      
      const userStr = localStorage.getItem('user_' + userEmail);
      if (userStr) {
        const user = JSON.parse(userStr);
        user.farmConfigured = true;
        localStorage.setItem('user_' + userEmail, JSON.stringify(user));
      }
      
      await loading.dismiss();
      
      this.showNotification('FARM_SETUP.SUCCESS.CONFIGURED', 'success');
      
      setTimeout(() => {
        this.router.navigate(['/dashboard']);
      }, 500);
      
    } catch (error) {
      console.error('❌ Erreur:', error);
      await loading.dismiss();
      this.showNotification('FARM_SETUP.ERRORS.CONFIGURATION_FAILED', 'error');
    }
  }

  // ========== UTILITAIRES ==========
  prepareSummary() {}

  getRegionName(regionValue: string): string {
    const region = this.tunisianRegions.find(r => r.value === regionValue);
    return region ? region.name : regionValue;
  }

  getSoilTypeText(soilType: string): string {
    const soilKeys: {[key: string]: string} = {
      'clay': 'FARM_SETUP.SOIL_TYPES.CLAY',
      'sandy': 'FARM_SETUP.SOIL_TYPES.SANDY',
      'loamy': 'FARM_SETUP.SOIL_TYPES.LOAMY',
      'peaty': 'FARM_SETUP.SOIL_TYPES.PEATY'
    };
    return soilKeys[soilType] || soilType;
  }

  getIrrigationTypeText(irrigationType: string): string {
    const irrigationKeys: {[key: string]: string} = {
      'drip': 'FARM_SETUP.IRRIGATION_TYPES.DRIP',
      'sprinkler': 'FARM_SETUP.IRRIGATION_TYPES.SPRINKLER',
      'surface': 'FARM_SETUP.IRRIGATION_TYPES.SURFACE'
    };
    return irrigationKeys[irrigationType] || irrigationType;
  }

  getCropName(crop: string | undefined): string {
    if (!crop) return '';
    const cropKeys: {[key: string]: string} = {
      'tomato': 'FARM_SETUP.CROPS.TOMATO',
      'potato': 'FARM_SETUP.CROPS.POTATO',
      'olive': 'FARM_SETUP.CROPS.OLIVE',
      'spinach': 'FARM_SETUP.CROPS.SPINACH',
      'lettuce': 'FARM_SETUP.CROPS.LETTUCE'
    };
    return cropKeys[crop] || crop;
  }

  async showNotification(key: string, type: 'success' | 'error' | 'warning' | 'info' = 'success') {
    const message = this.translate.instant(key);
    
    const toast = await this.toastController.create({
      message: message,
      duration: 3000,
      position: 'top',
      color: type === 'success' ? 'success' : 
             type === 'error' ? 'danger' : 
             type === 'warning' ? 'warning' : 'primary',
      buttons: [{ text: this.translate.instant('COMMON.OK'), role: 'cancel' }]
    });
    
    await toast.present();
  }
}