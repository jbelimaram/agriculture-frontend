import { Component, OnInit, ViewChild, ElementRef, ChangeDetectorRef } from '@angular/core';
import { ToastController, Platform } from '@ionic/angular';
import { Router } from '@angular/router';
import { TranslationService } from '../../services/translation.service';
import { Client } from '@gradio/client';

// Interfaces pour le typage
interface Disease {
  id: number;
  name: string;
  plant: string;
  description: string;
  symptoms: string[];
  treatment: string;
  prevention: string;
  images: string[];
  severity: string;
}

interface GradioConfidence {
  label: string;
  confidence: number;
}

interface GradioPrediction {
  label: string;
  confidences: GradioConfidence[];
}

interface GradioResponse {
  data: [GradioPrediction];
}

@Component({
  selector: 'app-diseases',
  templateUrl: './diseases.page.html',
  styleUrls: ['./diseases.page.scss'],
  standalone: false
})
export class DiseasesPage implements OnInit {
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('cameraFeed') cameraFeed!: ElementRef;
  @ViewChild('searchInput') searchInput!: ElementRef;

  // Hugging Face Space ID
  private readonly HF_SPACE_ID = 'NizarJebahi/Plant_Diseases_Classification';

  // Treatment recommendations for all disease classes
  private recommendations: { [key: string]: string } = {
    'Apple___Apple_scab': 'Appliquer un fongicide à base de cuivre (bouillie bordelaise) en prévention. En traitement curatif, utiliser un fongicide spécifique comme le difénoconazole et éliminer les feuilles infectées.',
    'Apple___Black_rot': 'Tailler et brûler les branches et fruits infectés. Appliquer un fongicide comme le mancozèbe au printemps et éviter les blessures sur les fruits.',
    'Apple___Cedar_apple_rust': 'Éliminer les genévriers proches qui servent d\'hôte alternatif. Pulvériser un fongicide comme le myclobutanil dès l\'apparition des symptômes.',
    'Apple___healthy': 'La plante est saine. Continuer les bonnes pratiques agricoles et surveiller régulièrement.',
    'Blueberry___healthy': 'La plante est saine. Maintenir une bonne gestion de l\'irrigation et surveiller régulièrement.',
    'Cherry_(including_sour)___Powdery_mildew': 'Pulvériser du soufre ou un fongicide à base de bicarbonate de potassium. Assurer une bonne aération des arbres.',
    'Cherry_(including_sour)___healthy': 'La plante est saine. Maintenir une bonne irrigation et surveiller régulièrement.',
    'Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot': 'Utiliser des semences traitées et pratiquer la rotation des cultures. Appliquer un fongicide comme l\'azoxystrobine pendant la croissance.',
    'Corn_(maize)___Common_rust_': 'Appliquer un fongicide comme le tébuconazole dès les premiers symptômes et privilégier des variétés résistantes.',
    'Corn_(maize)___Northern_Leaf_Blight': 'Labourer les résidus de culture après la récolte et utiliser des fongicides préventifs comme la pyraclostrobine.',
    'Corn_(maize)___healthy': 'La plante est saine. Continuer la surveillance et maintenir une fertilisation équilibrée.',
    'Grape___Black_rot': 'Supprimer les grappes et feuilles infectées et appliquer un fongicide comme le mancozèbe avant et après la floraison.',
    'Grape___Esca_(Black_Measles)': 'Aucun traitement curatif efficace. Tailler les parties atteintes et désinfecter les outils. Dans les cas graves, arracher les ceps infectés.',
    'Grape___Leaf_blight_(Isariopsis_Leaf_Spot)': 'Pulvériser un fongicide comme le folpel à la chute des feuilles et au débourrement. Maintenir un bon drainage du sol.',
    'Grape___healthy': 'La plante est saine. Maintenir une taille régulière et surveiller les symptômes.',
    'Orange___Haunglongbing_(Citrus_greening)': 'Aucun traitement curatif. Arracher les arbres infectés et lutter contre les psylles vecteurs avec des insecticides adaptés.',
    'Peach___Bacterial_spot': 'Appliquer des traitements à base de cuivre à l\'automne et au printemps et éviter les excès d\'azote.',
    'Peach___healthy': 'La plante est saine. Maintenir une bonne irrigation et surveiller les maladies.',
    'Pepper,_bell___Bacterial_spot': 'Utiliser des semences saines et pulvériser des traitements à base de cuivre ou des bactéricides. Pratiquer la rotation des cultures.',
    'Pepper,_bell___healthy': 'La plante est saine. Maintenir de bonnes pratiques culturales.',
    'Potato___Early_blight': 'Appliquer des fongicides préventifs comme le chlorothalonil et butter les plants pour protéger les tubercules.',
    'Potato___Late_blight': 'Pulvériser de la bouillie bordelaise en prévention ou utiliser des fongicides systémiques comme le métalaxyl. Détruire les plants fortement atteints.',
    'Potato___healthy': 'La plante est saine. Maintenir une bonne gestion de l\'irrigation et surveiller régulièrement.',
    'Raspberry___healthy': 'La plante est saine. Maintenir une bonne fertilisation et surveiller les parasites.',
    'Soybean___healthy': 'La plante est saine. Continuer la surveillance et pratiquer la rotation des cultures.',
    'Squash___Powdery_mildew': 'Pulvériser du soufre ou du bicarbonate de soude et arroser au pied pour éviter de mouiller le feuillage.',
    'Strawberry___Leaf_scorch': 'Éliminer les feuilles malades et appliquer un fongicide comme le captane après la récolte.',
    'Strawberry___healthy': 'La plante est saine. Maintenir une bonne aération des plants.',
    'Tomato___Bacterial_spot': 'Utiliser des semences certifiées et traiter avec des produits à base de cuivre. Pratiquer la rotation des cultures.',
    'Tomato___Early_blight': 'Pulvériser des fongicides comme le mancozèbe tous les 7 à 10 jours et utiliser du paillage pour éviter les projections de sol.',
    'Tomato___Late_blight': 'Appliquer de la bouillie bordelaise en prévention et utiliser des fongicides curatifs comme le cymoxanil en cas d\'infection.',
    'Tomato___Leaf_Mold': 'Améliorer la ventilation dans la culture et pulvériser un fongicide comme le chlorothalonil.',
    'Tomato___Septoria_leaf_spot': 'Éliminer les feuilles infectées et traiter avec un fongicide comme le difénoconazole. Éviter l\'humidité sur le feuillage.',
    'Tomato___Spider_mites Two-spotted_spider_mite': 'Utiliser un acaricide comme l\'abamectine ou introduire des acariens prédateurs. Maintenir une bonne humidité.',
    'Tomato___Target_Spot': 'Appliquer un fongicide comme l\'azoxystrobine en alternance avec du mancozèbe et réduire l\'humidité.',
    'Tomato___Tomato_Yellow_Leaf_Curl_Virus': 'Lutter contre les aleurodes vecteurs avec des insecticides et arracher les plants infectés.',
    'Tomato___Tomato_mosaic_virus': 'Désinfecter les outils et les mains, utiliser des variétés résistantes et éliminer les plants infectés.',
    'Tomato___healthy': 'La plante est saine. Continuer les bonnes pratiques culturales et surveiller régulièrement.'
  };

  // Langue courante
  currentLang: string = 'fr';

  // États des modals
  cameraModalOpen = false;
  diseaseModalOpen = false;

  // ===== PROPRIÉTÉS POUR LE CHATBOT =====
  chatbotOpen: boolean = false;

  // Données de la maladie sélectionnée
  selectedDisease: Disease | null = null;

  // Données d'analyse
  selectedImage: string | null = null;
  selectedFile: File | null = null;
  analyzing = false;
  analysisResult: any = null;
  currentYear = new Date().getFullYear();

  // Variables pour la progression
  progressValue: number = 0;
  currentProgressStep: number = 0;
  progressMessages = [
    'Téléchargement de l\'image...',
    'Analyse des caractéristiques...',
    'Comparaison avec la base de données...',
    'Génération des résultats...'
  ];

  // Pagination
  currentPage = 1;
  itemsPerPage = 6;
  totalPages = 1;

  // Navigation active
  activePage: string = 'diseases';

  // Variables de drag & drop
  isDragging = false;

  // Variables caméra
  private stream: MediaStream | null = null;
  private facingMode: 'user' | 'environment' = 'environment';

  // Barre de recherche
  searchTerm: string = '';

  // Base de connaissances avec typage explicite
  diseasesDatabase: Disease[] = [
    // MALADIES DE LA TOMATE
    {
      id: 1,
      name: "Mildiou",
      plant: "Tomate",
      description: "Maladie fongique grave causée par Phytophthora infestans qui peut détruire toute une récolte en quelques jours.",
      symptoms: ["Taches huileuses brun-vert sur feuilles", "Moisissure blanche au revers des feuilles", "Feuilles qui se dessèchent", "Taches brunes sur les tiges"],
      treatment: "1. Appliquer de la bouillie bordelaise (20g/L) tous les 10-15 jours\n2. Enlever et détruire les parties atteintes\n3. Utiliser des fongicides systémiques en cas d'attaque sévère",
      prevention: "1. Espacement des plants (60-80cm)\n2. Arrosage au pied sans mouiller les feuilles\n3. Rotation des cultures (3-4 ans)\n4. Choix de variétés résistantes",
      images: ["assets/photoSymptomes/tomato/tomate-mildiou-maladie.jpg"],
      severity: "Haute"
    },
    {
      id: 2,
      name: "Oïdium",
      plant: "Tomate",
      description: "Maladie fongique causée par Oidium neolycopersici qui apparaît surtout en période chaude et sèche.",
      symptoms: ["Poudre blanche sur feuilles et tiges", "Feuilles qui se déforment et jaunissent", "Croissance ralentie des plants"],
      treatment: "1. Appliquer du soufre en poudre ou en suspension\n2. Pulvérisations avec du bicarbonate de soude (5g/L)\n3. Fongicides à base de myclobutanil",
      prevention: "1. Bonne aération entre les plants\n2. Éviter les excès d'azote\n3. Arrosages réguliers",
      images: ["assets/photoSymptomes/tomato/oidium-feuille-tomate.jpg"],
      severity: "Moyenne"
    },
    {
      id: 3,
      name: "Alternariose",
      plant: "Tomate",
      description: "Maladie fongique causée par Alternaria solani qui affecte les feuilles, tiges et fruits.",
      symptoms: ["Taches brunes concentriques sur feuilles", "Nécrose des feuilles basales", "Lésions sur tiges", "Pourriture apicale des fruits"],
      treatment: "1. Fongicides à base de mancozèbe ou chlorothalonil\n2. Suppression des feuilles atteintes\n3. Traitements préventifs en période humide",
      prevention: "1. Rotation des cultures (2-3 ans minimum)\n2. Éviter l'humidité sur le feuillage\n3. Désinfection des outils",
      images: ["assets/photoSymptomes/tomato/Alternariose-tomate1-DB3.jpg"],
      severity: "Moyenne"
    },

    // MALADIES DE LA POMME DE TERRE
    {
      id: 4,
      name: "Mildiou de la pomme de terre",
      plant: "Pomme de terre",
      description: "Maladie dévastatrice causée par Phytophthora infestans, responsable de la famine en Irlande au 19ème siècle.",
      symptoms: ["Taches brunes sur feuilles avec bordure jaune", "Moisissure blanche au revers", "Tubercules pourris avec décoloration"],
      treatment: "1. Bouillie bordelaise en prévention\n2. Fongicides systémiques (métalaxyl)\n3. Destruction rapide des plants atteints",
      prevention: "1. Utiliser des plants certifiés sains\n2. Butter les plants régulièrement\n3. Récolte précoce si risque",
      images: ["assets/photoSymptomes/potato/mildiouPommeDeTerre.jpg"],
      severity: "Haute"
    },
    {
      id: 5,
      name: "Gale commune",
      plant: "Pomme de terre",
      description: "Maladie bactérienne affectant les tubercules, causée par Streptomyces scabies.",
      symptoms: ["Cicatrices liégeuses sur tubercules", "Lésions brunes irrégulières", "Tubercules déformés mais comestibles"],
      treatment: "1. Aucun traitement curatif disponible\n2. Arrosage régulier pendant la tubérisation\n3. Choix de variétés moins sensibles",
      prevention: "1. Maintenir un pH neutre (6.0-7.0)\n2. Rotation longue (4-5 ans)\n3. Éviter les fumiers frais",
      images: ["assets/photoSymptomes/potato/gale-commune-pomme-de-terre.jpg"],
      severity: "Faible"
    },
    {
      id: 6,
      name: "Taches brunes",
      plant: "Pomme de terre",
      description: "Maladie fongique causée par Alternaria alternata qui apparaît en fin de cycle.",
      symptoms: ["Petites taches brunes circulaires", "Feuilles qui jaunissent et sèchent", "Réduction de la photosynthèse"],
      treatment: "1. Fongicides préventifs à base de manèbe\n2. Élimination des débris végétaux\n3. Traitements dès apparition",
      prevention: "1. Rotation des cultures\n2. Éviter le stress hydrique\n3. Fertilisation équilibrée",
      images: ["assets/photoSymptomes/potato/taches-brunesPommeDeTerre.jpg"],
      severity: "Faible"
    },

    // MALADIES DU BLÉ
    {
      id: 7,
      name: "Rouille brune",
      plant: "Blé",
      description: "Maladie fongique causée par Puccinia triticina, très répandue dans les régions céréalières.",
      symptoms: ["Pustules brunes-orangées sur feuilles", "Présence de poudre orange", "Feuilles qui sèchent prématurément"],
      treatment: "1. Fongicides triazoles (tebuconazole)\n2. Traitements dès détection\n3. Choix de variétés résistantes",
      prevention: "1. Dates de semis appropriées\n2. Densité de semis modérée\n3. Rotation avec cultures non céréalières",
      images: ["assets/photoSymptomes/blé/ble-maladie-feuilles-rouille-brune-1024.jpg"],
      severity: "Moyenne"
    },
    {
      id: 8,
      name: "Septoriose",
      plant: "Blé",
      description: "Maladie fongique causée par Zymoseptoria tritici, principale maladie du blé en Europe.",
      symptoms: ["Taches jaunes devenant brunes", "Points noirs au centre des taches", "Feuilles qui sèchent de bas en haut"],
      treatment: "1. Fongicides à base de strobilurines\n2. Applications en T1 et T2\n3. Traitements préventifs en végétation",
      prevention: "1. Allongement des rotations\n2. Labour des résidus\n3. Choix de variétés tolérantes",
      images: ["assets/photoSymptomes/blé/septoriose.jpg"],
      severity: "Haute"
    },

    // MALADIES DU MAÏS
    {
      id: 9,
      name: "Helminthosporiose",
      plant: "Maïs",
      description: "Maladie fongique causée par Exserohilum turcicum qui affecte le rendement.",
      symptoms: ["Taches allongées gris-brun de 5-15cm", "Feuilles qui se dessèchent", "Réduction de la surface foliaire"],
      treatment: "1. Fongicides préventifs (trifloxystrobine)\n2. Traitement des semences\n3. Applications foliaires précoces",
      prevention: "1. Résistance variétale\n2. Rotation des cultures\n3. Destruction des résidus",
      images: ["assets/photoSymptomes/mais/helminthosporiose.jpg"],
      severity: "Moyenne"
    },
    {
      id: 10,
      name: "Pyrale du maïs",
      plant: "Maïs",
      description: "Ravageur (papillon) causant des dégâts importants sur tiges et épis.",
      symptoms: ["Galeries dans tiges et épis", "Tiges cassantes", "Épis endommagés", "Réduction du rendement"],
      treatment: "1. Traitements insecticides (deltaméthrine)\n2. Lutte biologique (trichogrammes)\n3. Broyage des tiges après récolte",
      prevention: "1. Labour profond après récolte\n2. Semis précoces\n3. Variétés résistantes",
      images: ["assets/photoSymptomes/mais/pyraleMais.jpg"],
      severity: "Moyenne"
    }
  ];

  filteredDiseases: Disease[] = [...this.diseasesDatabase];
  selectedPlant = '';

  constructor(
    private toastController: ToastController,
    private platform: Platform,
    private router: Router,
    private translationService: TranslationService,
    private cdr: ChangeDetectorRef
  ) {
    this.currentLang = this.translationService.getCurrentLang();
  }

  ngOnInit() {
    console.log('Page maladies initialisée avec succès');
    this.updatePagination();
  }

  // ============ GESTION DE LA LANGUE ============
  changeLanguage(lang: string): void {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
    this.cdr.detectChanges();
  }

  getCurrentLang(): string {
    return this.currentLang;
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

  // ==================== GESTION DES FICHIERS ====================
  triggerFileInput() {
    this.fileInput.nativeElement.click();
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file && file.type.match('image.*')) {
      this.selectedFile = file;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.selectedImage = e.target.result;
        this.analysisResult = null;
      };
      reader.readAsDataURL(file);
    } else {
      this.showNotification('Veuillez sélectionner une image valide', 'error');
    }
  }

  // ==================== DRAG & DROP ====================
  onDragEnter(event: DragEvent) {
    event.preventDefault();
    this.isDragging = true;
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
    
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.match('image.*')) {
        this.selectedFile = file;
        const reader = new FileReader();
        reader.onload = (e: any) => {
          this.selectedImage = e.target.result;
          this.analysisResult = null;
        };
        reader.readAsDataURL(file);
      } else {
        this.showNotification('Veuillez déposer une image valide', 'error');
      }
    }
  }

  // ==================== CAMÉRA ====================
  openCamera() {
    console.log('Ouvrir caméra');
    this.cameraModalOpen = true;
    setTimeout(() => this.startCamera(), 100);
  }

  async startCamera() {
    try {
      const constraints = {
        video: { 
          facingMode: this.facingMode
        },
        audio: false
      };
      
      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      if (this.cameraFeed?.nativeElement) {
        this.cameraFeed.nativeElement.srcObject = this.stream;
        console.log('Caméra démarrée');
      }
    } catch (error) {
      console.error('Erreur caméra:', error);
      this.showNotification('Impossible d\'accéder à la caméra', 'error');
      this.closeCamera();
    }
  }

  capturePhoto() {
    console.log('Capture photo');
    
    if (this.cameraFeed?.nativeElement) {
      const video = this.cameraFeed.nativeElement;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], "camera_photo.jpg", { type: "image/jpeg" });
            this.selectedFile = file;
            this.selectedImage = canvas.toDataURL('image/jpeg');
            this.analysisResult = null;
            console.log('Photo capturée avec succès');
            this.closeCamera();
          }
        }, 'image/jpeg');
      }
    }
  }

  switchCamera() {
    this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
    console.log('Changer caméra vers:', this.facingMode);
    
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    
    setTimeout(() => this.startCamera(), 100);
  }

  closeCamera() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
      console.log('Caméra fermée');
    }
    this.cameraModalOpen = false;
  }

  // ==================== ANALYSE D'IMAGE AVEC L'IA ====================
  async analyzeImage() {
    if (!this.selectedFile) {
      this.showNotification("Veuillez d'abord sélectionner une photo", 'warning');
      return;
    }
    
    this.analyzing = true;
    this.progressValue = 25;
    this.currentProgressStep = 1;
    
    try {
      const result = await this.callHuggingFaceAPI(this.selectedFile);
      
      this.progressValue = 100;
      this.currentProgressStep = 3;
      
      if (result.class === 'No leaf detected!') {
        this.analysisResult = {
          disease: 'Aucune feuille détectée',
          plant: 'Inconnue',
          probability: '100',
          treatment: 'Veuillez prendre une photo où une feuille est clairement visible.',
          classLabel: 'No leaf detected!'
        };
        this.showNotification('Aucune feuille détectée dans l\'image', 'warning');
        return;
      }
      
      const classLabel = result.class;
      const [plant, diseaseRaw] = classLabel.split('___');
      const disease = diseaseRaw ? diseaseRaw.replace(/_/g, ' ') : 'Inconnue';
      
      const treatment = this.recommendations[classLabel] || 'Traitement non spécifié. Consultez un expert agricole.';
      
      this.analysisResult = {
        disease: disease,
        plant: plant || 'Plante',
        probability: (result.confidence * 100).toFixed(1),
        treatment: treatment,
        classLabel: classLabel
      };
      
      this.showNotification('Analyse terminée avec succès', 'success');
    } catch (error) {
      console.error('Erreur lors de l\'analyse:', error);
      this.showNotification('Erreur lors de l\'analyse. Veuillez réessayer.', 'error');
      this.cancelAnalysis();
    } finally {
      this.analyzing = false;
    }
  }

  private async callHuggingFaceAPI(file: File): Promise<{ class: string; confidence: number }> {
    try {
      console.log('Connexion au Space Hugging Face...');
      this.progressValue = 50;
      
      const app = await Client.connect(this.HF_SPACE_ID);
      
      console.log('Connexion établie, appel de la prédiction...');
      this.progressValue = 75;
      this.currentProgressStep = 2;
      
      const result = await app.predict("/predict", [file]) as GradioResponse;
      
      console.log('Résultat reçu:', result);
      
      const prediction = result.data[0];
      
      if (!prediction || !prediction.confidences || prediction.confidences.length === 0) {
        throw new Error('Format de réponse inattendu');
      }
      
      const topConfidence = prediction.confidences[0];
      const predictedClass = topConfidence.label;
      const confidence = topConfidence.confidence;
      
      console.log(`✅ Prédiction: ${predictedClass} avec confiance ${confidence}`);
      
      return {
        class: predictedClass,
        confidence: confidence
      };
      
    } catch (error) {
      console.error('❌ Erreur dans callHuggingFaceAPI:', error);
      throw error;
    }
  }

  cancelAnalysis() {
    this.selectedImage = null;
    this.selectedFile = null;
    this.analysisResult = null;
    this.analyzing = false;
    this.progressValue = 0;
    this.currentProgressStep = 0;
  }

  showMoreInfo() {
    if (this.analysisResult && this.analysisResult.classLabel !== 'No leaf detected!') {
      const disease = this.diseasesDatabase.find((d: Disease) => 
        this.analysisResult.disease.toLowerCase().includes(d.name.toLowerCase()) || 
        d.name.toLowerCase().includes(this.analysisResult.disease.toLowerCase())
      );
      
      if (disease) {
        this.selectedDisease = disease;
        this.diseaseModalOpen = true;
      } else {
        this.showNotification('Information détaillée non disponible dans la base de données', 'warning');
      }
    }
  }

  // ==================== BARRE DE RECHERCHE ====================
  onSearch() {
    this.applyFilters();
  }

  onFilterChange() {
    this.applyFilters();
  }

  applyFilters() {
    let filtered: Disease[] = this.diseasesDatabase;
    
    if (this.selectedPlant) {
      filtered = filtered.filter((d: Disease) => d.plant === this.selectedPlant);
    }
    
    if (this.searchTerm.trim() !== '') {
      const term = this.searchTerm.toLowerCase().trim();
      filtered = filtered.filter((d: Disease) => 
        d.name.toLowerCase().includes(term) ||
        d.plant.toLowerCase().includes(term) ||
        d.description.toLowerCase().includes(term) ||
        d.symptoms.some((s: string) => s.toLowerCase().includes(term))
      );
    }
    
    this.filteredDiseases = filtered;
    this.currentPage = 1;
    this.updatePagination();
  }

  clearSearch() {
    this.searchTerm = '';
    this.selectedPlant = '';
    this.applyFilters();
    
    if (this.searchInput && this.searchInput.nativeElement) {
      this.searchInput.nativeElement.focus();
    }
  }

  get paginatedDiseases() {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    return this.filteredDiseases.slice(start, end);
  }

  updatePagination() {
    this.totalPages = Math.ceil(this.filteredDiseases.length / this.itemsPerPage);
    if (this.currentPage > this.totalPages && this.totalPages > 0) {
      this.currentPage = this.totalPages;
    }
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  showDiseaseDetails(disease: Disease) {
    console.log('Afficher détails pour:', disease.name);
    this.selectedDisease = disease;
    this.diseaseModalOpen = true;
  }

  closeDiseaseModal() {
    this.diseaseModalOpen = false;
    this.selectedDisease = null;
  }

  // ==================== UTILITAIRES ====================
  onImageError(event: any) {
    console.log('Image non trouvée, utilisation du fallback');
    event.target.src = 'assets/photoSymptomes/shapes.svg';
  }

  handleImageError(event: any) {
    console.log('Erreur chargement logo');
    const img = event.target as HTMLImageElement;
    img.src = 'https://ui-avatars.com/api/?name=AgriTunisie&background=4CAF50&color=fff&size=128';
  }

  isActive(route: string): boolean {
    return this.activePage === route;
  }

  async showNotification(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'success') {
    const toast = await this.toastController.create({
      message: message,
      duration: 3000,
      position: 'top',
      color: type === 'success' ? 'success' : 
             type === 'error' ? 'danger' : 
             type === 'warning' ? 'warning' : 'primary'
    });
    await toast.present();
  }

  logout(event?: Event) {
    if (event) {
      event.preventDefault();
    }
    this.router.navigate(['/login']);
  }
}