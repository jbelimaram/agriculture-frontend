import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';
import { Storage } from '@ionic/storage-angular';
import { TranslationService } from '../../services/translation.service';
import { TranslateService } from '@ngx-translate/core';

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
  // Variable pour la langue
  currentLang: string = 'fr';
  
  // Variables pour le header et footer
  currentYear: number = new Date().getFullYear();
  activePage: string = 'rendement';
  
  // ===== PROPRIÉTÉS POUR LE CHATBOT =====
  chatbotOpen: boolean = false;
  
  // Variables du formulaire
  selectedCrop: string = '';
  area: number = 1.0;
  soilType: string = 'loameux';
  ph: number = 6.5;
  organicMatter: number = 2.5;
  nitrogen: number = 100;
  phosphorus: number = 50;
  potassium: number = 50;
  rainfall: number = 800;
  temperature: number = 25;
  humidity: number = 70;
  sunlight: number = 8;
  plantingDensity: number = 150000;
  irrigationType: string = 'goutte';
  pesticideUse: string = 'moderate';
  rotation: string = 'cereale-legume';

  // Erreurs de validation
  cropError: string = '';
  areaError: string = '';
  densityError: string = '';

  // Résultats
  showResults: boolean = false;
  isLoading: boolean = false;
  currentPrediction: PredictionData | null = null;
  
  // Pour le graphique
  maxYieldValue: number = 50000;

  // Pour l'input de nom de prédiction
  predictionName: string = '';

  // NOUVELLES PROPRIÉTÉS POUR L'EXPLICATION
  confidenceLevel: number = 0;
  yieldPercentage: number = 0;
  explanationFactors: ExplanationData | null = null;

  constructor(
    private router: Router,
    private alertController: AlertController,
    private toastController: ToastController,
    private storage: Storage,
    private translationService: TranslationService,
    private translate: TranslateService
  ) {
    this.currentLang = this.translationService.getCurrentLang();
  }

  async ngOnInit() {
    await this.storage.create();
  }

  // ============ MÉTHODES POUR LE CHATBOT ============
  toggleChatbot(): void {
    this.chatbotOpen = !this.chatbotOpen;
  }

  onChatbotClose(): void {
    this.chatbotOpen = false;
  }

  // ============ GESTION DE LA LANGUE ============
  changeLanguage(lang: string): void {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
  }

  getCurrentLang(): string {
    return this.currentLang;
  }

  // ============ MÉTHODES DE NAVIGATION ============
  navigateTo(page: string) {
    this.activePage = page;
    this.router.navigate([`/${page}`]);
  }

  isActive(page: string): boolean {
    return this.activePage === page;
  }

  logout(event?: Event) {
    if (event) {
      event.preventDefault();
    }
    localStorage.removeItem('current_user');
    localStorage.removeItem('current_user_email');
    this.router.navigate(['/login']);
  }

  handleImageError(event: any) {
    event.target.src = 'assets/photos/logo-default.png';
  }

  // ============ MÉTHODES POUR LA SÉLECTION DES CULTURES ============
  selectCrop(crop: string) {
    this.selectedCrop = crop;
    this.cropError = '';
    this.updateYieldScale();
  }

  validateArea() {
    if (this.area <= 0) {
      this.areaError = 'La superficie doit être supérieure à 0';
    } else {
      this.areaError = '';
    }
  }

  validateDensity() {
    if (this.plantingDensity < 1000) {
      this.densityError = 'La densité doit être d\'au moins 1000 plants/ha';
    } else if (this.plantingDensity > 500000) {
      this.densityError = 'La densité ne peut pas dépasser 500000 plants/ha';
    } else {
      this.densityError = '';
    }
  }

  async showInfo(titleKey: string, messageKey: string) {
    const title = this.translate.instant(titleKey);
    const message = this.translate.instant(messageKey);
    
    const alert = await this.alertController.create({
      header: title,
      message: message,
      buttons: ['OK']
    });
    await alert.present();
  }

  async predictYield() {
    // Validation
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

    if (this.plantingDensity < 1000 || this.plantingDensity > 500000) {
      this.densityError = 'La densité doit être entre 1000 et 500000 plants/ha';
      await this.showToastMessage('La densité doit être entre 1000 et 500000 plants/ha', 'warning');
      return;
    }

    // Afficher le loader
    this.isLoading = true;

    // Simuler le calcul
    setTimeout(() => {
      this.generatePredictionResults();
      this.generateExplanation(); // NOUVELLE MÉTHODE
      this.isLoading = false;
      this.showResults = true;
      
      // Faire défiler jusqu'aux résultats
      setTimeout(() => {
        const resultsSection = document.querySelector('.results-section');
        if (resultsSection) {
          resultsSection.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    }, 2000);
  }

  generatePredictionResults() {
    // Calculer un rendement de base basé sur la culture
    let baseYield = 0;
    switch(this.selectedCrop) {
      case 'olive':
        baseYield = 8000;
        this.maxYieldValue = 20000;
        break;
      case 'tomate':
        baseYield = 40000;
        this.maxYieldValue = 80000;
        break;
      case 'pomme_de_terre':
        baseYield = 30000;
        this.maxYieldValue = 60000;
        break;
      case 'poivron':
        baseYield = 25000;
        this.maxYieldValue = 50000;
        break;
      case 'orange':
        baseYield = 20000;
        this.maxYieldValue = 40000;
        break;
      case 'grenade':
        baseYield = 15000;
        this.maxYieldValue = 30000;
        break;
      default:
        baseYield = 10000;
        this.maxYieldValue = 30000;
    }

    // Calcul des ajustements
    let yieldFactor = this.calculateYieldFactor();
    const finalYield = Math.round(baseYield * yieldFactor);

    // Calcul du pourcentage par rapport à l'objectif max
    this.yieldPercentage = Math.min(Math.round((finalYield / this.maxYieldValue) * 100), 100);
    
    // Calcul du niveau de confiance (entre 60% et 98%)
    this.confidenceLevel = Math.min(Math.round(70 + (yieldFactor * 10)), 98);

    // Créer l'objet de prédiction
    this.currentPrediction = {
      id: Date.now().toString(),
      name: '',
      crop: this.selectedCrop,
      area: this.area,
      soilType: this.soilType,
      ph: this.ph,
      organicMatter: this.organicMatter,
      nitrogen: this.nitrogen,
      phosphorus: this.phosphorus,
      potassium: this.potassium,
      rainfall: this.rainfall,
      temperature: this.temperature,
      humidity: this.humidity,
      sunlight: this.sunlight,
      plantingDensity: this.plantingDensity,
      irrigationType: this.irrigationType,
      pesticideUse: this.pesticideUse,
      rotation: this.rotation,
      yield: finalYield,
      date: new Date().toISOString()
    };
  }

  calculateYieldFactor(): number {
    let factor = 1.0;

    // Ajustements basés sur les paramètres
    if (this.ph >= 6 && this.ph <= 7) factor *= 1.1;
    if (this.organicMatter > 3) factor *= 1.05;
    if (this.irrigationType === 'goutte') factor *= 1.2;
    if (this.rotation !== 'none') factor *= 1.1;
    if (this.soilType === 'loameux') factor *= 1.15;
    if (this.soilType === 'sableux') factor *= 0.8;
    if (this.temperature >= 20 && this.temperature <= 25) factor *= 1.1;
    if (this.rainfall >= 500 && this.rainfall <= 800) factor *= 1.1;
    if (this.pesticideUse === 'moderate') factor *= 1.1;
    if (this.pesticideUse === 'none') factor *= 0.7;

    return factor;
  }

  // NOUVELLE MÉTHODE POUR GÉNÉRER L'EXPLICATION
  generateExplanation() {
    const positiveFactors: { text: string; impact: number }[] = [];
    const negativeFactors: { text: string; impact: number }[] = [];
    
    // Analyser chaque paramètre
    if (this.ph >= 6 && this.ph <= 7) {
      positiveFactors.push({ text: "pH optimal pour la culture", impact: 10 });
    } else if (this.ph < 5.5 || this.ph > 7.5) {
      negativeFactors.push({ text: "pH trop acide ou basique", impact: -8 });
    }
    
    if (this.organicMatter > 3) {
      positiveFactors.push({ text: "Sol riche en matière organique", impact: 5 });
    } else if (this.organicMatter < 2) {
      negativeFactors.push({ text: "Faible teneur en matière organique", impact: -5 });
    }
    
    if (this.irrigationType === 'goutte') {
      positiveFactors.push({ text: "Irrigation goutte-à-goutte (très efficace)", impact: 20 });
    } else if (this.irrigationType === 'aspersion') {
      positiveFactors.push({ text: "Irrigation par aspersion", impact: 10 });
    } else if (this.irrigationType === 'gravitaire') {
      negativeFactors.push({ text: "Irrigation gravitaire (peu efficace)", impact: -10 });
    }
    
    if (this.rotation !== 'none') {
      positiveFactors.push({ text: "Rotation culturale pratiquée", impact: 10 });
    } else {
      negativeFactors.push({ text: "Absence de rotation culturale", impact: -8 });
    }
    
    if (this.soilType === 'loameux') {
      positiveFactors.push({ text: "Type de sol idéal (loameux)", impact: 15 });
    } else if (this.soilType === 'argileux') {
      positiveFactors.push({ text: "Sol argileux (bonne rétention)", impact: 5 });
    } else if (this.soilType === 'sableux') {
      negativeFactors.push({ text: "Sol sableux (faible rétention)", impact: -10 });
    }
    
    if (this.temperature >= 20 && this.temperature <= 25) {
      positiveFactors.push({ text: "Température idéale", impact: 10 });
    } else if (this.temperature < 15 || this.temperature > 30) {
      negativeFactors.push({ text: "Température stressante pour la culture", impact: -10 });
    }
    
    if (this.rainfall >= 500 && this.rainfall <= 800) {
      positiveFactors.push({ text: "Précipitations optimales", impact: 10 });
    } else if (this.rainfall < 400) {
      negativeFactors.push({ text: "Précipitations insuffisantes", impact: -8 });
    } else if (this.rainfall > 1000) {
      negativeFactors.push({ text: "Excès de précipitations", impact: -5 });
    }
    
    if (this.pesticideUse === 'moderate') {
      positiveFactors.push({ text: "Utilisation modérée de pesticides", impact: 5 });
    } else if (this.pesticideUse === 'high') {
      negativeFactors.push({ text: "Utilisation excessive de pesticides", impact: -5 });
    } else if (this.pesticideUse === 'none') {
      negativeFactors.push({ text: "Aucune protection phytosanitaire", impact: -10 });
    }
    
    if (this.plantingDensity > 200000 && this.plantingDensity < 350000) {
      positiveFactors.push({ text: "Densité de plantation optimale", impact: 8 });
    } else if (this.plantingDensity > 400000) {
      negativeFactors.push({ text: "Densité trop élevée (compétition)", impact: -8 });
    } else if (this.plantingDensity < 100000) {
      negativeFactors.push({ text: "Densité trop faible", impact: -5 });
    }
    
    // Limiter le nombre de facteurs affichés (max 4 positifs, 3 négatifs)
    const topPositive = positiveFactors.slice(0, 4);
    const topNegative = negativeFactors.slice(0, 3);
    
    // Calculer le pourcentage total d'impact
    const totalPositiveImpact = topPositive.reduce((sum, f) => sum + f.impact, 0);
    const totalNegativeImpact = topNegative.reduce((sum, f) => sum + Math.abs(f.impact), 0);
    
    // Générer un résumé pertinent
    let summary = "";
    if (totalPositiveImpact > totalNegativeImpact + 10) {
      summary = "✅ Très bon potentiel ! Les facteurs favorables dominent largement. Votre rendement devrait être excellent.";
    } else if (totalPositiveImpact > totalNegativeImpact) {
      summary = "👍 Bon potentiel. Optimisez les facteurs limitants pour encore améliorer votre rendement.";
    } else if (totalPositiveImpact === totalNegativeImpact) {
      summary = "⚖️ Potentiel équilibré. Travaillez sur les points négatifs pour améliorer votre production.";
    } else {
      summary = "⚠️ Potentiel limité. Revoyez vos pratiques culturales (irrigation, rotation, densité) pour améliorer le rendement.";
    }
    
    this.explanationFactors = {
      positive: topPositive,
      negative: topNegative,
      summary: summary
    };
  }

  updateYieldScale() {
    if (!this.selectedCrop) return;
    
    switch(this.selectedCrop) {
      case 'olive':
        this.maxYieldValue = 20000;
        break;
      case 'tomate':
        this.maxYieldValue = 80000;
        break;
      case 'pomme_de_terre':
        this.maxYieldValue = 60000;
        break;
      case 'poivron':
        this.maxYieldValue = 50000;
        break;
      case 'orange':
        this.maxYieldValue = 40000;
        break;
      case 'grenade':
        this.maxYieldValue = 30000;
        break;
    }
  }

  getCropName(cropCode: string): string {
    switch(cropCode) {
      case 'olive': return 'Olivier';
      case 'tomate': return 'Tomate';
      case 'pomme_de_terre': return 'Pomme de terre';
      case 'poivron': return 'Poivron';
      case 'orange': return 'Orange';
      case 'grenade': return 'Grenade';
      default: return cropCode;
    }
  }

  // ============ MÉTHODES POUR LES NOMS DES TYPES ============
  getIrrigationTypeName(type: string): string {
    const names: {[key: string]: string} = {
      'pluie': 'Pluie seule',
      'gravitaire': 'Gravitaire',
      'aspersion': 'Aspersion',
      'goutte': 'Goutte-à-goutte',
      'pivot': 'Pivot centrale'
    };
    return names[type] || type;
  }

  getRotationName(rotation: string): string {
    const names: {[key: string]: string} = {
      'none': 'Aucune',
      'cereale-legume': 'Céréale-Légumineuse',
      'triennale': 'Rotation triennale',
      'complexe': 'Rotation complexe'
    };
    return names[rotation] || rotation;
  }

  getSoilTypeName(soilType: string): string {
    const names: {[key: string]: string} = {
      'argileux': 'Argileux',
      'limoneux': 'Limoneux',
      'sableux': 'Sableux',
      'loameux': 'Loameux'
    };
    return names[soilType] || soilType;
  }

  async savePrediction() {
    if (!this.currentPrediction) {
      await this.showToastMessage('Veuillez d\'abord effectuer une prédiction', 'warning');
      return;
    }

    if (!this.predictionName.trim()) {
      const alert = await this.alertController.create({
        header: 'Nom de la prédiction',
        message: 'Veuillez donner un nom à cette prédiction',
        inputs: [
          {
            name: 'name',
            type: 'text',
            placeholder: 'Ex: Champ Nord 2025',
            value: this.predictionName
          }
        ],
        buttons: [
          {
            text: 'Annuler',
            role: 'cancel'
          },
          {
            text: 'Sauvegarder',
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

    await this.storage.set('currentYieldPrediction', this.currentPrediction);
    await this.showToastMessage('Prédiction enregistrée avec succès!', 'success');
    this.predictionName = '';
  }

  async exportCsv() {
    if (!this.currentPrediction) {
      await this.showToastMessage('Aucune donnée à exporter', 'warning');
      return;
    }

    let csvContent = 'Données de prédiction de rendement\n\n';
    csvContent += 'Paramètre,Valeur\n';
    csvContent += `Culture,${this.getCropName(this.currentPrediction.crop)}\n`;
    csvContent += `Superficie,${this.currentPrediction.area} ha\n`;
    csvContent += `Type de sol,${this.getSoilTypeName(this.currentPrediction.soilType)}\n`;
    csvContent += `pH,${this.currentPrediction.ph}\n`;
    csvContent += `Matière organique,${this.currentPrediction.organicMatter}%\n`;
    csvContent += `Azote,${this.currentPrediction.nitrogen} kg/ha\n`;
    csvContent += `Phosphore,${this.currentPrediction.phosphorus} kg/ha\n`;
    csvContent += `Potassium,${this.currentPrediction.potassium} kg/ha\n`;
    csvContent += `Précipitations,${this.currentPrediction.rainfall} mm\n`;
    csvContent += `Température,${this.currentPrediction.temperature}°C\n`;
    csvContent += `Humidité,${this.currentPrediction.humidity}%\n`;
    csvContent += `Ensoleillement,${this.currentPrediction.sunlight} h/jour\n`;
    csvContent += `Densité de plantation,${this.currentPrediction.plantingDensity} plants/ha\n`;
    csvContent += `Type d'irrigation,${this.getIrrigationTypeName(this.currentPrediction.irrigationType)}\n`;
    csvContent += `Utilisation de pesticides,${this.currentPrediction.pesticideUse}\n`;
    csvContent += `Rotation des cultures,${this.getRotationName(this.currentPrediction.rotation)}\n`;
    csvContent += `Rendement estimé,${this.currentPrediction.yield} kg/ha\n`;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `prediction_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    await this.showToastMessage('Données exportées en CSV', 'success');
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

  // ============ MÉTHODES UTILITAIRES ============
  calculateBarHeight(value: number, maxValue: number): number {
    return (value / maxValue) * 100;
  }

  formatNumber(value: number): string {
    return value.toLocaleString('fr-FR');
  }
}