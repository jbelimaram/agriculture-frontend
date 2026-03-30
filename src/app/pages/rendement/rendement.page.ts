import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';
import { Storage } from '@ionic/storage-angular';
import { TranslationService } from '../../services/translation.service';
import { TranslateService } from '@ngx-translate/core';
import { Client } from '@gradio/client';

interface PredictionData {
  id: string;
  name: string;
  crop: string;
  area: number;
  soilType: string;
  ph: number;
  organicMatter: number;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  rainfall: number;
  temperature: number;
  humidity: number;
  sunlight: number;
  plantingDensity: number;
  irrigationType: string;
  pesticideUse: string;
  rotation: string;
  yield: number;
  totalYield: number;
  date: string;
}

interface ExplanationFactor {
  text: string;
  impact: number;
}

interface ExplanationData {
  positive: { text: string; impact: number }[];
  negative: { text: string; impact: number }[];
  summary: string;
}

@Component({
  selector: 'app-rendement',
  templateUrl: './rendement.page.html',
  styleUrls: ['./rendement.page.scss'],
  standalone: false
})
export class RendementPage implements OnInit {
  // Langue
  currentLang: string = 'fr';
  currentYear: number = new Date().getFullYear();
  activePage: string = 'rendement';
  chatbotOpen: boolean = false;

  // Hugging Face Space ID
  private readonly HF_SPACE_ID = 'NizarJebahi/prediction_de_rendement';
  private gradioClient: any = null;

  // Précision réelle du modèle
  private readonly MODEL_ACCURACY = 91;

  // ===== PARAMÈTRES =====
  region: string = 'nord';
  selectedCrop: string = '';
  area: number = 1.0;
  soilType: string = 'limoneux';
  rainfall: number = 600;
  temperature: number = 22;
  fertilizerUsed: string = 'oui';
  irrigationType: string = 'goutte';
  weatherCondition: string = 'ensoleille';
  daysToHarvest: number = 120;

  // Erreurs
  cropError: string = '';
  areaError: string = '';

  // Résultats
  showResults: boolean = false;
  isLoading: boolean = false;
  currentPrediction: PredictionData | null = null;
  maxYieldValue: number = 5000;
  predictionName: string = '';

  // Explication
  confidenceLevel: number = 0;
  yieldPercentage: number = 0;
  explanationFactors: ExplanationData | null = null;

  // ===== OPTIONS POUR LES SÉLECTEURS (SOLUTION POUR LA TRADUCTION) =====
  regionOptions: { value: string; label: string }[] = [];
  soilTypeOptions: { value: string; label: string }[] = [];
  fertilizerOptions: { value: string; label: string }[] = [];
  irrigationTypeOptions: { value: string; label: string }[] = [];
  weatherOptions: { value: string; label: string }[] = [];

  constructor(
    private router: Router,
    private alertController: AlertController,
    private toastController: ToastController,
    private storage: Storage,
    private translationService: TranslationService,
    private translate: TranslateService,
    private cdr: ChangeDetectorRef
  ) {
    this.currentLang = this.translationService.getCurrentLang();
  }

  async ngOnInit() {
    await this.storage.create();
    await this.initGradioClient();
    
    // Initialiser les options des sélecteurs
    this.initializeOptions();
    
    // Écouter les changements de langue pour mettre à jour l'affichage
    this.translate.onLangChange.subscribe(() => {
      // Mettre à jour les options des sélecteurs
      this.initializeOptions();
      
      // Mettre à jour l'explication si nécessaire
      if (this.showResults && this.currentPrediction) {
        this.generateExplanation();
        this.cdr.detectChanges();
      }
      
      // Forcer la mise à jour du template
      this.cdr.detectChanges();
    });
  }

  // ============ INITIALISATION DES OPTIONS POUR LES SÉLECTEURS ============
  private initializeOptions() {
    // Régions
    this.regionOptions = [
      { value: 'nord', label: this.translate.instant('RENDEMENT.REGIONS.NORTH') },
      { value: 'sud', label: this.translate.instant('RENDEMENT.REGIONS.SOUTH') },
      { value: 'est', label: this.translate.instant('RENDEMENT.REGIONS.EAST') },
      { value: 'ouest', label: this.translate.instant('RENDEMENT.REGIONS.WEST') }
    ];

    // Types de sol
    this.soilTypeOptions = [
      { value: 'argileux', label: this.translate.instant('RENDEMENT.SOIL_TYPES.CLAY') },
      { value: 'sableux', label: this.translate.instant('RENDEMENT.SOIL_TYPES.SANDY') },
      { value: 'limoneux', label: this.translate.instant('RENDEMENT.SOIL_TYPES.LOAMY') },
      { value: 'limon', label: this.translate.instant('RENDEMENT.SOIL_TYPES.SILT') }
    ];

    // Engrais
    this.fertilizerOptions = [
      { value: 'oui', label: this.translate.instant('COMMON.YES') },
      { value: 'non', label: this.translate.instant('COMMON.NO') }
    ];

    // Types d'irrigation
    this.irrigationTypeOptions = [
      { value: 'goutte', label: this.translate.instant('RENDEMENT.IRRIGATION_TYPES.DRIP') },
      { value: 'aspersion', label: this.translate.instant('RENDEMENT.IRRIGATION_TYPES.SPRINKLER') },
      { value: 'surface', label: this.translate.instant('RENDEMENT.IRRIGATION_TYPES.SURFACE') },
      { value: 'souterraine', label: this.translate.instant('RENDEMENT.IRRIGATION_TYPES.SUBSURFACE') }
    ];

    // Conditions météo
    this.weatherOptions = [
      { value: 'ensoleille', label: this.translate.instant('RENDEMENT.WEATHER.SUNNY') },
      { value: 'pluvieux', label: this.translate.instant('RENDEMENT.WEATHER.RAINY') },
      { value: 'nuageux', label: this.translate.instant('RENDEMENT.WEATHER.CLOUDY') }
    ];
  }

  // ============ INITIALISATION GRADIO CLIENT ============
  private async initGradioClient() {
    try {
      this.gradioClient = await Client.connect(this.HF_SPACE_ID);
      console.log('✅ Client Gradio connecté avec succès');
    } catch (error) {
      console.error('❌ Erreur de connexion au client Gradio:', error);
    }
  }

  // ============ CHATBOT ============
  toggleChatbot(): void {
    this.chatbotOpen = !this.chatbotOpen;
  }
  
  onChatbotClose(): void {
    this.chatbotOpen = false;
  }

  // ============ LANGUE ============
  changeLanguage(lang: string): void {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
    // Les options seront mises à jour via le subscribe de onLangChange
  }
  
  getCurrentLang(): string {
    return this.currentLang;
  }

  // ============ NAVIGATION ============
  navigateTo(page: string) {
    this.activePage = page;
    this.router.navigate([`/${page}`]);
  }
  
  isActive(page: string): boolean {
    return this.activePage === page;
  }
  
  logout(event?: Event) {
    if (event) event.preventDefault();
    localStorage.removeItem('current_user');
    localStorage.removeItem('current_user_email');
    this.router.navigate(['/login']);
  }
  
  handleImageError(event: any) {
    event.target.src = 'assets/photos/logo-default.png';
  }

  // ============ SÉLECTION CULTURE ============
  selectCrop(crop: string) {
    this.selectedCrop = crop;
    this.cropError = '';
    this.updateYieldScale();
  }

  // ============ VALIDATION ============
  validateArea() {
    if (this.area <= 0) {
      this.areaError = 'La superficie doit être supérieure à 0';
    } else {
      this.areaError = '';
    }
  }

  validateDaysToHarvest() {
    if (this.daysToHarvest < 60) {
      this.daysToHarvest = 60;
      this.showToastMessage('Les jours avant récolte ont été ajustés à 60 (minimum requis)', 'warning');
    } else if (this.daysToHarvest > 150) {
      this.daysToHarvest = 150;
      this.showToastMessage('Les jours avant récolte ont été ajustés à 150 (maximum autorisé)', 'warning');
    }
  }

  // ============ MAPPING VERS LES VALEURS ATTENDUES PAR L'API ============
  private mapRegion(region: string): string {
    const mapping: Record<string, string> = {
      nord: 'North',
      sud: 'South',
      est: 'East',
      ouest: 'West'
    };
    return mapping[region] || 'North';
  }

  private mapSoilType(soil: string): string {
    const mapping: Record<string, string> = {
      argileux: 'Clay',
      limoneux: 'Loam',
      sableux: 'Sandy',
      limon: 'Silt'
    };
    return mapping[soil] || 'Loam';
  }

  private mapCrop(crop: string): string {
    const mapping: Record<string, string> = {
      cotton: 'Cotton',
      rice: 'Rice',
      barley: 'Barley',
      soybean: 'Soybean',
      wheat: 'Wheat',
      maize: 'Maize'
    };
    return mapping[crop] || 'Wheat';
  }

  private mapFertilizer(fert: string): boolean {
    return fert === 'oui';
  }

  private mapIrrigation(irr: string): string {
    const mapping: Record<string, string> = {
      goutte: 'Goutte-à-goutte',
      aspersion: 'Aspersion',
      surface: 'Surface',
      souterraine: 'Souterraine'
    };
    return mapping[irr] || 'Goutte-à-goutte';
  }

  private mapWeather(weather: string): string {
    const mapping: Record<string, string> = {
      ensoleille: 'Sunny',
      pluvieux: 'Rainy',
      nuageux: 'Cloudy'
    };
    return mapping[weather] || 'Sunny';
  }

  // ============ MÉTHODES DE TRADUCTION POUR L'AFFICHAGE ============
  getTranslatedCropName(cropCode: string): string {
    if (!cropCode) return '';
    const key = `RENDEMENT.CROPS.${cropCode.toUpperCase()}`;
    return this.translate.instant(key);
  }

  getTranslatedSoilType(soilType: string): string {
    if (!soilType) return '';
    const mapping: { [key: string]: string } = {
      'argileux': 'CLAY',
      'limoneux': 'LOAMY',
      'sableux': 'SANDY',
      'limon': 'SILT'
    };
    const key = `RENDEMENT.SOIL_TYPES.${mapping[soilType] || 'LOAMY'}`;
    return this.translate.instant(key);
  }

  getTranslatedIrrigationType(type: string): string {
    if (!type) return '';
    const mapping: { [key: string]: string } = {
      'goutte': 'DRIP',
      'aspersion': 'SPRINKLER',
      'surface': 'SURFACE',
      'souterraine': 'SUBSURFACE'
    };
    const key = `RENDEMENT.IRRIGATION_TYPES.${mapping[type] || 'DRIP'}`;
    return this.translate.instant(key);
  }

  getTranslatedRegion(regionCode: string): string {
    if (!regionCode) return '';
    const mapping: { [key: string]: string } = {
      'nord': 'NORTH',
      'sud': 'SOUTH',
      'est': 'EAST',
      'ouest': 'WEST'
    };
    const key = `RENDEMENT.REGIONS.${mapping[regionCode] || 'NORTH'}`;
    return this.translate.instant(key);
  }

  getTranslatedWeatherCondition(condition: string): string {
    if (!condition) return '';
    const mapping: { [key: string]: string } = {
      'ensoleille': 'SUNNY',
      'pluvieux': 'RAINY',
      'nuageux': 'CLOUDY'
    };
    const key = `RENDEMENT.WEATHER.${mapping[condition] || 'SUNNY'}`;
    return this.translate.instant(key);
  }

  getTranslatedFertilizer(used: string): string {
    return used === 'oui' ? this.translate.instant('COMMON.YES') : this.translate.instant('COMMON.NO');
  }

  // ============ APPEL GRADIO CLIENT ============
  private async callPredictionAPI(): Promise<number> {
    if (!this.gradioClient) {
      await this.initGradioClient();
      if (!this.gradioClient) throw new Error('Client Gradio non disponible');
    }

    const validDaysToHarvest = Math.min(150, Math.max(60, this.daysToHarvest));
    if (validDaysToHarvest !== this.daysToHarvest) {
      this.daysToHarvest = validDaysToHarvest;
      console.warn(`Jours avant récolte ajusté à ${validDaysToHarvest}`);
    }

    const params = [
      this.mapRegion(this.region),
      this.mapSoilType(this.soilType),
      this.mapCrop(this.selectedCrop),
      this.rainfall,
      this.temperature,
      this.mapFertilizer(this.fertilizerUsed),
      this.mapIrrigation(this.irrigationType),
      this.mapWeather(this.weatherCondition),
      this.daysToHarvest
    ];

    console.log('📤 Appel Gradio avec paramètres:', params);

    try {
      const result = await this.gradioClient.predict('/predict', params);
      console.log('📥 Réponse brute:', result);

      if (result && result.data && Array.isArray(result.data) && result.data.length > 0) {
        const responseString = String(result.data[0]);
        const match = responseString.match(/[-+]?\d*\.?\d+/);
        if (match) {
          const predictionTonPerHa = parseFloat(match[0]);
          if (!isNaN(predictionTonPerHa)) {
            return predictionTonPerHa * 1000;
          }
        }
      }

      throw new Error(`Format de réponse inattendu: ${JSON.stringify(result)}`);
    } catch (error: any) {
      console.error('❌ Erreur détaillée:', error);
      if (error.message && error.message.includes('minimum')) {
        throw new Error('La valeur des jours avant récolte doit être entre 60 et 150');
      }
      throw error;
    }
  }

  // ============ PRÉDICTION ============
  async predictYield() {
    if (!this.selectedCrop) {
      this.cropError = 'Veuillez sélectionner une culture';
      await this.showToastMessage('Veuillez sélectionner une culture', 'warning');
      return;
    }
    
    if (this.area <= 0) {
      this.areaError = 'La superficie doit être supérieure à 0';
      await this.showToastMessage('La superficie doit être supérieure à 0', 'warning');
      return;
    }

    this.validateDaysToHarvest();
    this.isLoading = true;
    this.showResults = false;
    
    try {
      const predictionKgPerHa = await this.callPredictionAPI();
      this.generatePredictionResults(predictionKgPerHa);
      this.generateExplanation();
      this.showResults = true;
      await this.showToastMessage('Prédiction réalisée avec succès!', 'success');
    } catch (error) {
      console.error('Erreur API:', error);
      await this.showToastMessage('Erreur lors de la prédiction. Veuillez réessayer.', 'danger');
      this.showResults = false;
    } finally {
      this.isLoading = false;
    }
    
    if (this.showResults) {
      setTimeout(() => {
        const resultsSection = document.querySelector('.results-section');
        if (resultsSection) {
          resultsSection.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    }
  }

  // ============ GÉNÉRATION DES RÉSULTATS ============
  private generatePredictionResults(predictedKgPerHa: number) {
    this.updateYieldScale();
    this.yieldPercentage = Math.min(Math.round((predictedKgPerHa / this.maxYieldValue) * 100), 100);
    this.confidenceLevel = this.MODEL_ACCURACY;
    
    const totalYield = predictedKgPerHa * this.area;
    
    this.currentPrediction = {
      id: Date.now().toString(),
      name: '',
      crop: this.selectedCrop,
      area: this.area,
      soilType: this.soilType,
      ph: 0,
      organicMatter: 0,
      nitrogen: 0,
      phosphorus: 0,
      potassium: 0,
      rainfall: this.rainfall,
      temperature: this.temperature,
      humidity: 0,
      sunlight: 0,
      plantingDensity: 0,
      irrigationType: this.irrigationType,
      pesticideUse: '',
      rotation: '',
      yield: Math.round(predictedKgPerHa),
      totalYield: Math.round(totalYield),
      date: new Date().toISOString()
    };
  }

  // ============ GÉNÉRATION DE L'EXPLICATION ============
  generateExplanation() {
    const positiveFactors: { text: string; impact: number }[] = [];
    const negativeFactors: { text: string; impact: number }[] = [];

    // Région
    if (this.region === 'nord') positiveFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.REGION_NORTH'), impact: 10 });
    else if (this.region === 'sud') negativeFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.REGION_SOUTH'), impact: -10 });
    else if (this.region === 'est') positiveFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.REGION_EAST'), impact: 5 });
    else if (this.region === 'ouest') negativeFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.REGION_WEST'), impact: -5 });

    // Sol
    if (this.soilType === 'limoneux') positiveFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.SOIL_LOAMY'), impact: 15 });
    else if (this.soilType === 'argileux') positiveFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.SOIL_CLAY'), impact: 8 });
    else if (this.soilType === 'sableux') negativeFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.SOIL_SANDY'), impact: -15 });
    else if (this.soilType === 'limon') positiveFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.SOIL_SILT'), impact: 10 });

    // Précipitations
    if (this.rainfall >= 500 && this.rainfall <= 800) positiveFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.RAINFALL_OPTIMAL'), impact: 10 });
    else if (this.rainfall < 300) negativeFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.RAINFALL_LOW'), impact: -20 });
    else if (this.rainfall > 1200) negativeFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.RAINFALL_HIGH'), impact: -15 });

    // Température
    if (this.temperature >= 20 && this.temperature <= 25) positiveFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.TEMPERATURE_OPTIMAL'), impact: 10 });
    else if (this.temperature < 15 || this.temperature > 30) negativeFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.TEMPERATURE_STRESS'), impact: -15 });

    // Engrais
    if (this.fertilizerUsed === 'oui') positiveFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.FERTILIZER_USED'), impact: 20 });
    else negativeFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.FERTILIZER_NOT_USED'), impact: -20 });

    // Irrigation
    if (this.irrigationType === 'goutte') positiveFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.IRRIGATION_DRIP'), impact: 25 });
    else if (this.irrigationType === 'aspersion') positiveFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.IRRIGATION_SPRINKLER'), impact: 15 });
    else if (this.irrigationType === 'surface') negativeFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.IRRIGATION_SURFACE'), impact: -10 });
    else if (this.irrigationType === 'souterraine') positiveFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.IRRIGATION_SUBSURFACE'), impact: 20 });

    // Météo
    if (this.weatherCondition === 'ensoleille') positiveFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.WEATHER_SUNNY'), impact: 10 });
    else if (this.weatherCondition === 'pluvieux') negativeFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.WEATHER_RAINY'), impact: -10 });
    else if (this.weatherCondition === 'nuageux') positiveFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.WEATHER_CLOUDY'), impact: 5 });

    // Jours récolte
    if (this.daysToHarvest > 150) positiveFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.HARVEST_LONG'), impact: 10 });
    else if (this.daysToHarvest < 90) negativeFactors.push({ text: this.translate.instant('RENDEMENT.EXPLANATION.HARVEST_SHORT'), impact: -10 });

    const topPositive = positiveFactors.slice(0, 4);
    const topNegative = negativeFactors.slice(0, 3);

    const totalPositiveImpact = topPositive.reduce((sum, f) => sum + f.impact, 0);
    const totalNegativeImpact = topNegative.reduce((sum, f) => sum + Math.abs(f.impact), 0);

    let summary = "";
    if (totalPositiveImpact > totalNegativeImpact + 15) {
      summary = this.translate.instant('RENDEMENT.EXPLANATION.SUMMARY_EXCELLENT');
    } else if (totalPositiveImpact > totalNegativeImpact) {
      summary = this.translate.instant('RENDEMENT.EXPLANATION.SUMMARY_GOOD');
    } else if (totalPositiveImpact === totalNegativeImpact) {
      summary = this.translate.instant('RENDEMENT.EXPLANATION.SUMMARY_AVERAGE');
    } else {
      summary = this.translate.instant('RENDEMENT.EXPLANATION.SUMMARY_LIMITED');
    }

    this.explanationFactors = {
      positive: topPositive,
      negative: topNegative,
      summary: summary
    };
  }

  updateYieldScale() {
    if (!this.selectedCrop) return;
    switch (this.selectedCrop) {
      case 'cotton':   this.maxYieldValue = 5000; break;
      case 'rice':     this.maxYieldValue = 8000; break;
      case 'barley':   this.maxYieldValue = 6000; break;
      case 'soybean':  this.maxYieldValue = 4000; break;
      case 'wheat':    this.maxYieldValue = 7000; break;
      case 'maize':    this.maxYieldValue = 10000; break;
      default:         this.maxYieldValue = 5000;
    }
  }

  // ============ AFFICHAGE DU RENDEMENT TOTAL ============
  getFormattedTotalYield(): string {
    if (!this.currentPrediction) return '0';
    return this.formatNumber(this.currentPrediction.totalYield) + ' kg';
  }

  // ============ SAUVEGARDE / EXPORT ============
  async savePrediction() {
    if (!this.currentPrediction) {
      await this.showToastMessage('Veuillez d\'abord effectuer une prédiction', 'warning');
      return;
    }
    
    if (!this.predictionName.trim()) {
      const alert = await this.alertController.create({
        header: this.translate.instant('RENDEMENT.SAVE_PREDICTION.TITLE'),
        message: this.translate.instant('RENDEMENT.SAVE_PREDICTION.MESSAGE'),
        inputs: [{ name: 'name', type: 'text', placeholder: this.translate.instant('RENDEMENT.SAVE_PREDICTION.PLACEHOLDER'), value: this.predictionName }],
        buttons: [
          { text: this.translate.instant('COMMON.CANCEL'), role: 'cancel' },
          {
            text: this.translate.instant('RENDEMENT.SAVE_PREDICTION.SAVE'),
            handler: async (data) => {
              if (data.name && data.name.trim()) {
                this.predictionName = data.name.trim();
                this.currentPrediction!.name = this.predictionName;
                await this.saveToStorage();
              }
            }
          }
        ]
      });
      await alert.present();
      return;
    }
    
    this.currentPrediction.name = this.predictionName;
    await this.saveToStorage();
  }

  async saveToStorage() {
    if (!this.currentPrediction) return;
    
    try {
      const existingPredictions = await this.storage.get('yieldPredictions') || [];
      const updatedPredictions = [this.currentPrediction, ...existingPredictions];
      await this.storage.set('yieldPredictions', updatedPredictions);
      await this.storage.set('currentYieldPrediction', this.currentPrediction);
      
      await this.showToastMessage(this.translate.instant('RENDEMENT.SAVE_PREDICTION.SUCCESS'), 'success');
      this.predictionName = '';
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      await this.showToastMessage(this.translate.instant('RENDEMENT.SAVE_PREDICTION.ERROR'), 'danger');
    }
  }

  async exportCsv() {
    if (!this.currentPrediction) {
      await this.showToastMessage(this.translate.instant('RENDEMENT.EXPORT.NO_DATA'), 'warning');
      return;
    }

    const rows = [
      [this.translate.instant('RENDEMENT.EXPORT.REPORT_TITLE')],
      [this.translate.instant('RENDEMENT.EXPORT.GENERATED_ON', { date: new Date().toLocaleDateString('fr-FR'), time: new Date().toLocaleTimeString('fr-FR') })],
      [],
      [this.translate.instant('RENDEMENT.EXPORT.GENERAL_INFO')],
      [this.translate.instant('RENDEMENT.EXPORT.PARAMETER'), this.translate.instant('RENDEMENT.EXPORT.VALUE'), this.translate.instant('RENDEMENT.EXPORT.UNIT')],
      [this.translate.instant('RENDEMENT.CROP_SELECTION.TITLE'), this.getTranslatedCropName(this.currentPrediction.crop), '-'],
      [this.translate.instant('RENDEMENT.PARAMETERS.AREA'), this.currentPrediction.area.toString().replace('.', ','), 'ha'],
      [this.translate.instant('RENDEMENT.PARAMETERS.SOIL_TYPE'), this.getTranslatedSoilType(this.currentPrediction.soilType), '-'],
      [this.translate.instant('RENDEMENT.PARAMETERS.REGION'), this.getTranslatedRegion(this.region), '-'],
      [],
      [this.translate.instant('RENDEMENT.EXPORT.CLIMATE_CONDITIONS')],
      [this.translate.instant('RENDEMENT.EXPORT.PARAMETER'), this.translate.instant('RENDEMENT.EXPORT.VALUE'), this.translate.instant('RENDEMENT.EXPORT.UNIT')],
      [this.translate.instant('RENDEMENT.PARAMETERS.RAINFALL'), this.currentPrediction.rainfall.toString().replace('.', ','), 'mm'],
      [this.translate.instant('RENDEMENT.PARAMETERS.TEMPERATURE'), this.currentPrediction.temperature.toString().replace('.', ','), '°C'],
      [this.translate.instant('RENDEMENT.PARAMETERS.WEATHER_CONDITION'), this.getTranslatedWeatherCondition(this.weatherCondition), '-'],
      [this.translate.instant('RENDEMENT.PARAMETERS.DAYS_TO_HARVEST'), this.daysToHarvest.toString(), 'jours'],
      [],
      [this.translate.instant('RENDEMENT.EXPORT.CULTURAL_PRACTICES')],
      [this.translate.instant('RENDEMENT.EXPORT.PARAMETER'), this.translate.instant('RENDEMENT.EXPORT.VALUE'), this.translate.instant('RENDEMENT.EXPORT.UNIT')],
      [this.translate.instant('RENDEMENT.PARAMETERS.FERTILIZER_USED'), this.getTranslatedFertilizer(this.fertilizerUsed), '-'],
      [this.translate.instant('RENDEMENT.PARAMETERS.IRRIGATION_TYPE'), this.getTranslatedIrrigationType(this.currentPrediction.irrigationType), '-'],
      [],
      [this.translate.instant('RENDEMENT.EXPORT.PREDICTION_RESULTS')],
      [this.translate.instant('RENDEMENT.EXPORT.PARAMETER'), this.translate.instant('RENDEMENT.EXPORT.VALUE'), this.translate.instant('RENDEMENT.EXPORT.UNIT')],
      [this.translate.instant('RENDEMENT.RESULTS.ESTIMATED_YIELD'), this.currentPrediction.yield.toString().replace('.', ','), 'kg/ha'],
      [this.translate.instant('RENDEMENT.RESULTS.TOTAL_YIELD'), this.currentPrediction.totalYield.toString().replace('.', ','), 'kg'],
      [this.translate.instant('RENDEMENT.RESULTS.CONFIDENCE'), this.MODEL_ACCURACY.toString(), '%'],
      [],
      [this.translate.instant('RENDEMENT.EXPORT.ADDITIONAL_INFO')],
      [this.translate.instant('RENDEMENT.EXPORT.PREDICTION_ID'), this.currentPrediction.id, '-'],
      [this.translate.instant('RENDEMENT.EXPORT.PREDICTION_DATE'), new Date(this.currentPrediction.date).toLocaleDateString('fr-FR'), '-'],
      [this.translate.instant('RENDEMENT.EXPORT.PREDICTION_TIME'), new Date(this.currentPrediction.date).toLocaleTimeString('fr-FR'), '-'],
      [],
      [this.translate.instant('RENDEMENT.EXPORT.FACTORS_ANALYSIS')],
      [this.translate.instant('RENDEMENT.EXPORT.TYPE'), this.translate.instant('RENDEMENT.EXPORT.FACTOR'), this.translate.instant('RENDEMENT.EXPORT.IMPACT')]
    ];

    if (this.explanationFactors?.positive) {
      this.explanationFactors.positive.forEach(factor => {
        rows.push([this.translate.instant('RENDEMENT.EXPORT.POSITIVE'), factor.text, `+${factor.impact}%`]);
      });
    }

    if (this.explanationFactors?.negative) {
      this.explanationFactors.negative.forEach(factor => {
        rows.push([this.translate.instant('RENDEMENT.EXPORT.NEGATIVE'), factor.text, `${factor.impact}%`]);
      });
    }

    if (this.explanationFactors?.summary) {
      rows.push([]);
      rows.push([this.translate.instant('RENDEMENT.EXPORT.SUMMARY')]);
      rows.push([this.explanationFactors.summary]);
    }

    rows.push([]);
    rows.push([this.translate.instant('RENDEMENT.EXPORT.END_REPORT')]);

    const csvContent = rows.map(row => row.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const dateStr = new Date().toISOString().slice(0, 10);
    const cropName = this.getTranslatedCropName(this.currentPrediction.crop).toLowerCase();
    const fileName = `prediction_${cropName}_${dateStr}.csv`;
    
    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    await this.showToastMessage(this.translate.instant('RENDEMENT.EXPORT.SUCCESS', { fileName }), 'success');
  }

  async showToastMessage(message: string, color: 'success' | 'warning' | 'danger' | 'primary' = 'primary') {
    const toast = await this.toastController.create({ 
      message, 
      duration: 3000, 
      color, 
      position: 'top' 
    });
    await toast.present();
  }

  calculateBarHeight(value: number, maxValue: number): number {
    return (value / maxValue) * 100;
  }
  
  formatNumber(value: number): string {
    return value.toLocaleString('fr-FR');
  }
}