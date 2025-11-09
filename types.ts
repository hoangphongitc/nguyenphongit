export enum ImageModel {
  GEMINI_FLASH_IMAGE = 'gemini-2.5-flash-image',
  NANO_BANANA = 'nano-banana', 
  IMAGEN_4 = 'imagen-4.0-generate-001',
}

export enum UnifiedVideoModel {
  VEO_2 = 'veo-2.0-generate-001',
  VEO_3_1_FAST = 'veo-3.1-fast-generate-preview',
  VEO_3_1 = 'veo-3.1-generate-preview',
  SORA = 'sora',
}

export enum VideoInputType {
  TEXT = 'text',
  IMAGE = 'image',
  FRAME = 'frame',
}

export interface VideoTask {
  id: number;
  name: string; // The display name for the task in the queue
  prompt: string; // The actual prompt (can be JSON string or text)
  sceneNumber?: number; // For sorting scenes from the script generator
  inputType: VideoInputType;
  model: UnifiedVideoModel;
  aspectRatio: AspectRatio;
  outputCount: number;
  videoStyle: string;
  quality: '720p' | '1080p';
  imageFile: File | null;
  imagePreview?: string;
  status: 'pending' | 'processing' | 'done' | 'failed';
  startTime: number | null;
  endTime: number | null;
  videoUrls: string[];
  error: string | null;
  progressMessage: string;
}


export enum ImageQuality {
  Q_2K = '2K',
  Q_4K = '4K',
  Q_8K = '8K',
  Q_16K = '16K',
}

export enum AspectRatio {
  SQUARE = '1:1',
  PORTRAIT_9_16 = '9:16',
  PORTRAIT_4_5 = '4:5',
  PORTRAIT_3_4 = '3:4',
  PORTRAIT_2_3 = '2:3',
  LANDSCAPE_16_9 = '16:9',
  LANDSCAPE_4_3 = '4:3',
  LANDSCAPE_21_9 = '21:9',
}

export enum IDPhotoBackgroundColor {
    WHITE = 'Trắng',
    BLUE = 'Xanh dương',
    RED = 'Đỏ',
    GRAY = 'Xám',
}

export interface GenerationOptions {
  referenceImage: File | null;
  outfitImage: File | null;
  accessoryImage: File | null;
  handheldProductImage: File | null;
  styleTemplateImage: File | null;
  model: ImageModel;
  quality: ImageQuality;
  aspectRatio: AspectRatio;
  imageStyle: string;
  imageCount: number;
  prompt: string;
  poseDescription?: string;
  productName: string;
  productDescription: string;
}

export interface SimpleGenerationOptions {
  referenceImage: File | null;
  model: ImageModel;
  quality: ImageQuality;
  aspectRatio: AspectRatio;
  imageCount: number;
  prompt: string;
  imageStyle?: string;
}

export interface MultiModalGenerationOptions {
  images: File[];
  prompt: string; // The system prompt template
  userText?: string; // The user-provided text to be filtered and inserted
  imageCount: number;
  quality: ImageQuality;
  model?: ImageModel;
}

export interface UploadedImage {
  file: File;
  preview: string;
}

export interface AiContentTopicResult {
  post: string;
  prompt_en: string;
  prompt_vi: string;
}

// --- New Detailed Video Script Interfaces ---

export interface DialogueLine {
    character: string;
    line: string;
}

export interface Scene {
    scene_number: number;
    setting: string;
    duration_seconds: number;
    action: string[];
    dialogue: DialogueLine[];
    camera_shots: string[];
    sound_effects: string[];
    image_prompt: string;
    video_prompt: string;
}

export interface Character {
    name: string;
    description: string;
}

export interface CharacterImagePrompt {
    character_name: string;
    prompt: string;
}

export interface VideoScriptResult {
    title: string;
    logline: string;
    characters: Character[];
    scenes: Scene[];
    final_video_prompt: string;
    character_image_prompts: CharacterImagePrompt[];
}

export type CharacterImageState = Record<string, { src: string | null; loading: boolean }>;

// --- Detailed Video Prompt for Video Studio ---

export interface DetailedVideoPrompt {
  task: "video_generation";
  model: UnifiedVideoModel;
  title: string;
  description: string;
  metadata: {
    duration: string;
    aspect_ratio: AspectRatio;
    resolution: string;
    fps: number;
    style: string;
    tone: string;
  };
  scene: {
    setting: {
      location: string;
      lighting: string;
      environment_sound: string;
    };
    characters: Array<{
      name: string;
      species: string;
      appearance: string;
      emotion: string;
      action: string;
      voice: string;
    }>;
    dialogues: Array<{
      speaker: string;
      text: string;
      emotion: string;
      action: string;
    }>;
    camera: Array<{
      type: string;
      movement: string;
      focus: string;
      duration: string;
      angle: string;
    }>;
    soundtrack: {
      music: string;
      fx: string[];
    };
    output: {
      render_engine: string;
      quality: string;
      color_grading: string;
      style_reference: string;
    };
  };
}