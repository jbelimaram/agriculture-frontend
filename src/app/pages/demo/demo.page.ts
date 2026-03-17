import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { AlertController } from '@ionic/angular';
import { DemoService } from '../../services/demo.service';
import { TranslationService } from '../../services/translation.service'; // ← AJOUTER
import { 
  DemoParcelle, 
  DemoMetrics, 
  DemoIrrigation,
  DemoDisease,
  DemoDiseaseAnalysis,
  DemoYieldParams,
  DemoYieldPrediction
} from '../../services/demo.service';

@Component({
  selector: 'app-demo',
  templateUrl: './demo.page.html',
  styleUrls: ['./demo.page.scss'],
  standalone: false
})
export class DemoPage implements OnInit, OnDestroy {
  
  currentLang: string = 'fr';
  selectedTab: string = 'irrigation';
  
  parcelles: DemoParcelle[] = [];
  selectedParcelleId: string = '';
  
  currentMetrics: DemoMetrics = {
    soilMoisture: 68,
    temperature: 24,
    airHumidity: 62,
    timestamp: new Date()
  };
  
  irrigationDecision: DemoIrrigation = { 
    active: false, 
    confidence: 92, 
    explanation: 'Humidité du sol suffisante (68%)'
  };
  
  diseases: DemoDisease[] = [];
  analyzing = false;
  analysisResult: DemoDiseaseAnalysis | null = null;
  
  yieldParams: DemoYieldParams = {
    crop: 'Blé',
    ph: 6.5,
    organicMatter: 2.5,
    irrigationType: 'aspersion'
  };
  yieldResult: DemoYieldPrediction | null = null;
  isPredicting = false;

  private metricsSubscription: Subscription | null = null;

  constructor(
    private demoService: DemoService,
    private alertController: AlertController,
    private translationService: TranslationService,  // ← AJOUTER
    private cdr: ChangeDetectorRef                   // ← AJOUTER
  ) {
    this.currentLang = this.translationService.getCurrentLang();
  }

  ngOnInit() {
    this.loadStaticData();
    this.startMetricsStream();
  }

  ngOnDestroy() {
    this.metricsSubscription?.unsubscribe();
  }

  changeLanguage(lang: string) {
    this.translationService.switchLanguage(lang);
    this.currentLang = lang;
    this.cdr.detectChanges();
  }

  private loadStaticData() {
    this.parcelles = this.demoService.getParcelles();
    if (this.parcelles.length > 0) {
      this.selectedParcelleId = this.parcelles[0].id;
    }
    this.diseases = this.demoService.getDiseases();
  }

  private startMetricsStream() {
    this.metricsSubscription = this.demoService.getMetricsStream().subscribe({
      next: (metrics: DemoMetrics) => {
        this.currentMetrics = metrics;
        this.updateIrrigationDecision();
      },
      error: (error: any) => console.error('Erreur flux:', error)
    });
  }

  onParcelleChange() {
    this.updateIrrigationDecision();
  }

  private updateIrrigationDecision() {
    if (this.selectedParcelleId) {
      this.irrigationDecision = this.demoService.getIrrigationDecision(
        this.selectedParcelleId, 
        this.currentMetrics
      );
    }
  }

  analyzeDisease() {
    this.analyzing = true;
    this.analysisResult = null;
    
    this.demoService.analyzeDisease()
      .then((result: DemoDiseaseAnalysis) => {
        this.analysisResult = result;
        this.analyzing = false;
      })
      .catch((error: any) => {
        console.error('Erreur analyse:', error);
        this.analyzing = false;
      });
  }

  resetAnalysis() {
    this.analysisResult = null;
  }

  async showDiseaseDetails(disease: DemoDisease) {
    const alert = await this.alertController.create({
      header: disease.name,
      subHeader: disease.plant,
      message: `
        <div style="text-align: left">
          <p><strong>${this.getTranslation('DEMO.DISEASE.DESCRIPTION')}:</strong> ${disease.description}</p>
          <p><strong>${this.getTranslation('DEMO.DISEASE.SYMPTOMS')}:</strong></p>
          <ul>
            ${disease.symptoms.map(s => `<li>${s}</li>`).join('')}
          </ul>
          <p><strong>${this.getTranslation('DEMO.DISEASE.TREATMENT')}:</strong> ${disease.treatment}</p>
        </div>
      `,
      buttons: [this.getTranslation('COMMON.OK')]
    });
    await alert.present();
  }

  predictYield() {
    if (!this.yieldParams.crop) return;
    this.isPredicting = true;
    
    setTimeout(() => {
      this.yieldResult = this.demoService.predictYield(this.yieldParams);
      this.isPredicting = false;
    }, 1500);
  }

  getSeverityColor(severity: string): string {
    return this.demoService.getSeverityColor(severity);
  }

  // Helper pour les traductions dans le code TypeScript
  private getTranslation(key: string): string {
    // À implémenter si besoin, mais pour l'instant on utilise le HTML
    return key;
  }
}