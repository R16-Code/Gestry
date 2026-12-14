import type {
  FaceDetector,
  FilesetResolver,
  HandLandmarker,
} from '@mediapipe/tasks-vision';
import type { FaceBox, Point2D, VisionSample } from './types';

const WASM_ROOT =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';

const FACE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite';

const HAND_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

export class VisionEngine {
  private faceDetector: FaceDetector | null = null;
  private handLandmarker: HandLandmarker | null = null;
  private faceInitPromise: Promise<void> | null = null;
  private handInitPromise: Promise<void> | null = null;
  private wasmFileset: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>> | null = null;
  private visionModulePromise: Promise<typeof import('@mediapipe/tasks-vision')> | null = null;
  private lastTimestamp = -1;
  private lastFaces: FaceBox[] = [];

  private loadVisionModule() {
    if (!this.visionModulePromise) {
      this.visionModulePromise = import('@mediapipe/tasks-vision');
    }
    return this.visionModulePromise;
  }

  async initFace(onStatus?: (msg: string) => void): Promise<void> {
    if (this.faceDetector) return;
    if (this.faceInitPromise) return this.faceInitPromise;

    this.faceInitPromise = (async () => {
      onStatus?.('Menyiapkan runtime lokal MediaPipe...');
      const { FaceDetector, FilesetResolver } = await this.loadVisionModule();
      if (!this.wasmFileset) {
        this.wasmFileset = await FilesetResolver.forVisionTasks(WASM_ROOT);
      }
      onStatus?.('Memuat detektor multi-wajah ringan (230 KB)...');
      this.faceDetector = await FaceDetector.createFromOptions(this.wasmFileset, {
        baseOptions: {
          modelAssetPath: FACE_MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        minDetectionConfidence: 0.56,
        minSuppressionThreshold: 0.35,
      });
    })().catch(async () => {
      const { FaceDetector, FilesetResolver } = await this.loadVisionModule();
      if (!this.wasmFileset) {
        this.wasmFileset = await FilesetResolver.forVisionTasks(WASM_ROOT);
      }
      this.faceDetector = await FaceDetector.createFromOptions(this.wasmFileset, {
        baseOptions: {
          modelAssetPath: FACE_MODEL_URL,
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        minDetectionConfidence: 0.56,
        minSuppressionThreshold: 0.35,
      });
    });

    return this.faceInitPromise;
  }

  async initHand(onStatus?: (msg: string) => void): Promise<void> {
    if (this.handLandmarker) return;
    if (this.handInitPromise) return this.handInitPromise;

    this.handInitPromise = (async () => {
      const { HandLandmarker, FilesetResolver } = await this.loadVisionModule();
      if (!this.wasmFileset) {
        this.wasmFileset = await FilesetResolver.forVisionTasks(WASM_ROOT);
      }
      onStatus?.('Memuat model pengenal gestur tangan...');
      this.handLandmarker = await HandLandmarker.createFromOptions(this.wasmFileset, {
        baseOptions: {
          modelAssetPath: HAND_MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    })().catch(async () => {
      const { HandLandmarker, FilesetResolver } = await this.loadVisionModule();
      if (!this.wasmFileset) {
        this.wasmFileset = await FilesetResolver.forVisionTasks(WASM_ROOT);
      }
      this.handLandmarker = await HandLandmarker.createFromOptions(this.wasmFileset, {
        baseOptions: {
          modelAssetPath: HAND_MODEL_URL,
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
    });

    return this.handInitPromise;
  }

  detect(video: HTMLVideoElement, detectHands: boolean, detectFace = true): VisionSample | null {
    if (!this.faceDetector || video.readyState < 2 || video.videoWidth === 0) {
      return null;
    }

    const now = performance.now();
    const ts = now <= this.lastTimestamp ? this.lastTimestamp + 1 : now;
    this.lastTimestamp = ts;

    const vw = video.videoWidth;
    const vh = video.videoHeight;

    let faces = this.lastFaces;
    if (detectFace) {
      const faceResult = this.faceDetector.detectForVideo(video, ts);
      faces = (faceResult.detections ?? [])
        .map((det) => {
          const box = det.boundingBox;
          const kp = det.keypoints ?? [];
          const nose = kp[2];
          const x = box ? box.originX / vw : (nose?.x ?? 0.5) - 0.1;
          const y = box ? box.originY / vh : (nose?.y ?? 0.45) - 0.12;
          const width = box ? box.width / vw : 0.2;
          const height = box ? box.height / vh : 0.24;
          const noseX = nose?.x ?? x + width / 2;
          const noseY = nose?.y ?? y + height * 0.48;
          const score = det.categories?.[0]?.score ?? 0.8;

          return { x, y, width, height, noseX, noseY, score };
        })
        .filter((f) => f.width > 0.045 && f.height > 0.045)
        .sort((a, b) => b.width * b.height - a.width * a.height);
      this.lastFaces = faces;
    }

    let handLandmarks: Point2D[] | null = null;
    let handCenter: Point2D | null = null;

    if (detectHands && this.handLandmarker) {
      const handResult = this.handLandmarker.detectForVideo(video, ts);
      const firstHand = handResult.landmarks?.[0];
      if (firstHand && firstHand.length >= 21) {
        handLandmarks = firstHand.map((pt) => ({ x: pt.x, y: pt.y }));
        handCenter = { x: firstHand[9].x, y: firstHand[9].y };
      }
    }

    return {
      faces,
      faceCount: faces.length,
      handLandmarks,
      handCenter,
      timestamp: Date.now(),
    };
  }

  dispose(): void {
    this.faceDetector?.close();
    this.handLandmarker?.close();
    this.faceDetector = null;
    this.handLandmarker = null;
    this.faceInitPromise = null;
    this.handInitPromise = null;
    this.lastFaces = [];
  }
}
