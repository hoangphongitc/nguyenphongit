import { GoogleGenAI, Modality, Type } from "@google/genai";
import { GenerationOptions, ImageModel, SimpleGenerationOptions, MultiModalGenerationOptions, AiContentTopicResult, VideoTask, UnifiedVideoModel, ImageQuality, VideoScriptResult, AspectRatio } from '../types';
import { IMMUTABLE_CORE_RULES, SIMPLE_RULES_FOR_IMAGEN, ADVANCED_STYLE_OPTIONS } from '../constants';
import { fileToBase64 } from '../utils/fileUtils';
import { getApiKey } from './apiKeyService';

// Detect if running in a standalone environment (e.g., not AI Studio)
const IS_STANDALONE = typeof (window as any).aistudio === 'undefined';

const getAiClient = () => {
    const key = getApiKey('google');
    if (!key) {
        throw new Error('Chưa cung cấp Google AI API Key. Vui lòng nhập API Key của bạn.');
    }
    return new GoogleGenAI({ apiKey: key });
};

const getVideoClientAndKey = (model: UnifiedVideoModel) => {
    const isVeoModel = model === UnifiedVideoModel.VEO_2 || model === UnifiedVideoModel.VEO_3_1_FAST || model === UnifiedVideoModel.VEO_3_1;
    
    // Use environment key for Veo models ONLY if NOT in standalone mode.
    const useEnvKey = isVeoModel && !IS_STANDALONE;

    if (useEnvKey) {
        const envKey = process.env.API_KEY;
        if (!envKey) {
            throw new Error('Môi trường chưa được cấu hình API Key cho mô hình Veo.');
        }
        return {
            ai: new GoogleGenAI({ apiKey: envKey }),
            apiKeyForDownload: envKey,
        };
    } else {
        // For all other cases (non-Veo models, or Veo in standalone), use the user-provided key.
        const userKey = getApiKey('google');
        if (!userKey) {
            throw new Error('Chưa cung cấp Google AI API Key. Vui lòng nhập API Key của bạn.');
        }
        return {
            ai: new GoogleGenAI({ apiKey: userKey }),
            apiKeyForDownload: userKey,
        };
    }
};

const imageToPart = async (file: File) => {
    const base64Data = await fileToBase64(file);
    return {
        inlineData: {
            data: base64Data,
            mimeType: file.type,
        },
    };
};

function parseDataUrl(dataUrl: string): { mimeType: string; base64Data: string } | null {
    const match = dataUrl.match(/^data:(.+);base64,(.+)$/);
    if (!match) return null;
    return {
        mimeType: match[1],
        base64Data: match[2],
    };
}

const resolveVideoModelAndConfig = (model: UnifiedVideoModel, quality: '720p' | '1080p'): { apiModel: string; resolution?: '720p' | '1080p' } => {
    const apiModel: string = model;
    let resolution: '720p' | '1080p' | undefined = quality;

    if (model === UnifiedVideoModel.VEO_3_1_FAST) {
        resolution = '720p'; // This model only supports 720p
    } else if (model === UnifiedVideoModel.VEO_2) {
        resolution = undefined; // Resolution config not applicable for Veo 2
    }
    
    return { apiModel, resolution };
};

const filterFaceAndAgeDescriptions = async (prompt: string): Promise<string> => {
    if (!prompt || !prompt.trim()) {
        return ""; // Return empty if prompt is empty
    }
    const ai = getAiClient();
    const model = 'gemini-2.5-flash';
    const instruction = `You are an intelligent text filter. Your task is to analyze the following user prompt and remove ONLY the parts that describe a person's facial features (like eyes, nose, mouth, skin, chin), their age (like 'young girl', 'old man'), their gender (like 'man', 'woman', 'boy', 'girl'), or their hair (like hairstyle or hair color). Keep all other parts of the prompt, such as descriptions of clothing, background, actions, lighting, and style. Return only the cleaned prompt.

User Prompt: "${prompt}"

Cleaned Prompt:`;

    try {
        const response = await ai.models.generateContent({
            model,
            contents: instruction,
        });
        return response.text.trim();
    } catch (error) {
        console.warn("Could not filter prompt, using original prompt.", error);
        return prompt; // Fallback to original prompt on error
    }
};


export const generateVideoForTask = async (
    task: VideoTask,
    onStatusUpdate: (status: string) => void
): Promise<string[]> => {
    
    const { ai, apiKeyForDownload } = getVideoClientAndKey(task.model);
    const videoUrls: string[] = [];

    const styleDescriptions: { [key: string]: string } = {
        'default': 'Mặc định (AI) – hình ảnh hiện đại, trung tính, tự nhiên.',
        'cinematic': 'Cinematic (Điện ảnh) – ánh sáng tương phản mạnh, màu sắc ấm, hiệu ứng điện ảnh.',
        'anime': 'Anime (Hoạt hình) – nhân vật hoạt hình, màu sắc tươi, ánh sáng ảo diệu.',
        'documentary': 'Documentary (Tài liệu) – hình ảnh chân thực, ánh sáng tự nhiên, nhịp chậm, mang tính thông tin.',
        'vlog': 'Vlog (Đời thường) – góc quay cận, camera cầm tay, nhịp nhanh, tự nhiên và thân mật.',
        'retro': 'Retro (Cổ điển) – hiệu ứng phim cũ, màu ấm, cảm giác hoài niệm.',
    };

    const selectedStyleDescription = styleDescriptions[task.videoStyle] || styleDescriptions['default'];
    
    let finalPrompt = task.prompt;
    try {
        // Check if the prompt is a JSON string
        const parsedPrompt = JSON.parse(task.prompt);
        // If it is, construct a more detailed prompt for the video generation model
        if (parsedPrompt.description && parsedPrompt.style) {
             finalPrompt = `${parsedPrompt.description}, ${parsedPrompt.style}`;
        }
    } catch (e) {
        // Not a JSON string, use the original prompt
        finalPrompt = `Bạn là một hệ thống tạo video AI chuyên nghiệp.
Dựa trên phong cách người dùng chọn, hãy tạo video có bố cục, ánh sáng, chuyển cảnh, và màu sắc tương ứng.
Phong cách đã chọn: ${selectedStyleDescription}
Nội dung video được mô tả sau dấu hai chấm: "${task.prompt}"`;
    }


    for (let i = 0; i < task.outputCount; i++) {
        onStatusUpdate(`Đang tạo video ${i + 1} / ${task.outputCount}...`);
        
        const { apiModel, resolution } = resolveVideoModelAndConfig(task.model, task.quality);

        const config: any = {
            numberOfVideos: 1,
            aspectRatio: task.aspectRatio,
        };

        if (resolution) {
            config.resolution = resolution;
        }

        const payload: any = {
            model: apiModel,
            prompt: finalPrompt,
            config: config,
        };

        if ((task.inputType === 'image' || task.inputType === 'frame') && task.imageFile) {
            const base64Data = await fileToBase64(task.imageFile);
            payload.image = {
                imageBytes: base64Data,
                mimeType: task.imageFile.type,
            };
        }
        
        let operation;
        try {
            operation = await ai.models.generateVideos(payload);
        } catch(e: any) {
            throw e;
        }


        onStatusUpdate(`Video ${i + 1}: Đã gửi yêu cầu, đang chờ xử lý...`);

        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 10000));
            onStatusUpdate(`Video ${i + 1}: Đang kiểm tra tiến trình...`);
            try {
                operation = await ai.operations.getVideosOperation({ operation: operation });
            } catch (e: any) {
                throw e;
            }
        }

        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (!downloadLink) {
            throw new Error(`Không thể tạo video ${i + 1}. Không tìm thấy link tải.`);
        }
        
        onStatusUpdate(`Video ${i + 1}: Đang tải xuống...`);
        const finalUrl = `${downloadLink}&key=${apiKeyForDownload}`;
        const response = await fetch(finalUrl);

        if (!response.ok) {
            throw new Error(`Không thể tải video ${i + 1} từ link: ${response.statusText}`);
        }
        const videoBlob = await response.blob();
        videoUrls.push(URL.createObjectURL(videoBlob));
    }

    return videoUrls;
};


export const editImageWithBase64 = async (imageDataUrl: string, prompt: string, quality: ImageQuality): Promise<string> => {
    const ai = getAiClient();
    const parsedData = parseDataUrl(imageDataUrl);
    if (!parsedData) {
        throw new Error('Định dạng URL dữ liệu hình ảnh không hợp lệ.');
    }

    const filteredPrompt = await filterFaceAndAgeDescriptions(prompt);
    
    const finalPrompt = `**Yêu cầu chỉnh sửa:** ${filteredPrompt}\n**YÊU CẦU CHẤT LƯỢNG:** Nâng cấp và xuất ảnh ở chất lượng ${quality}, đảm bảo độ chi tiết sắc nét và chân thực.`;

    const imagePart = {
        inlineData: {
            data: parsedData.base64Data,
            mimeType: parsedData.mimeType,
        },
    };
    const textPart = { text: finalPrompt };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [imagePart, textPart] },
        config: {
            systemInstruction: IMMUTABLE_CORE_RULES,
            responseModalities: [Modality.IMAGE],
        },
    });

    const resultPart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
    if (resultPart?.inlineData) {
        return `data:${resultPart.inlineData.mimeType};base64,${resultPart.inlineData.data}`;
    } else {
        throw new Error('Không thể chỉnh sửa ảnh. Vui lòng thử lại.');
    }
};

export const generateVideoFromImage = async (
    imageDataUrl: string, 
    prompt: string, 
    model: UnifiedVideoModel, 
    onStatusUpdate: (status: string) => void
): Promise<string> => {
    
    const { ai, apiKeyForDownload } = getVideoClientAndKey(model);

    const parsedData = parseDataUrl(imageDataUrl);
    if (!parsedData) {
        throw new Error('Định dạng URL dữ liệu hình ảnh không hợp lệ.');
    }

    onStatusUpdate('Bắt đầu quá trình tạo video...');

    const { apiModel, resolution } = resolveVideoModelAndConfig(model, '720p'); // Default to 720p for single generation

    const config: any = {
        numberOfVideos: 1,
        aspectRatio: '16:9'
    };

    if (resolution) {
        config.resolution = resolution;
    }
    
    let operation;
    try {
        operation = await ai.models.generateVideos({
            model: apiModel,
            prompt: prompt,
            image: {
                imageBytes: parsedData.base64Data,
                mimeType: parsedData.mimeType,
            },
            config: config
        });
    } catch (e: any) {
        throw e;
    }

    onStatusUpdate('Đã gửi yêu cầu, đang chờ xử lý. Việc này có thể mất vài phút...');

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        onStatusUpdate('Đang kiểm tra tiến trình...');
        try {
            operation = await ai.operations.getVideosOperation({ operation: operation });
        } catch (e: any) {
            throw e;
        }
    }

    onStatusUpdate('Xử lý hoàn tất! Đang lấy link video...');

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;

    if (!downloadLink) {
        throw new Error('Không thể tạo video. Không tìm thấy link tải.');
    }
    
    const finalUrl = `${downloadLink}&key=${apiKeyForDownload}`;
    
    onStatusUpdate('Đang tải video...');
    const response = await fetch(finalUrl);
    if (!response.ok) {
        throw new Error(`Không thể tải video từ link: ${response.statusText}`);
    }
    const videoBlob = await response.blob();
    return URL.createObjectURL(videoBlob);
};


export const refineMultiImagePrompt = async (imageFiles: File[], userPrompt: string): Promise<string> => {
    const ai = getAiClient();
    if (imageFiles.length === 0 && !userPrompt.trim()) {
        throw new Error("Cần có mô tả hoặc ảnh để hoàn thiện prompt.");
    }
    const model = 'gemini-2.5-flash';

    let instruction: string;
    const parts: any[] = [];

    if (imageFiles.length > 0) {
        instruction = `Bạn là một trợ lý AI chuyên nghiệp trong việc tạo prompt cho các tác vụ image-to-image, với quy tắc cốt lõi là BẢO TOÀN TUYỆT ĐỐI KHUÔN MẶT từ ảnh tham chiếu.

Nhiệm vụ của bạn là phân tích mô tả của người dùng và tạo ra một prompt chi tiết để đặt người trong ảnh tham chiếu vào một bối cảnh hoàn toàn mới, sắc nét và chất lượng cao.

**Mô tả của người dùng:** "${userPrompt || 'Người dùng chưa nhập mô tả. Hãy tự tạo một bối cảnh sáng tạo, ví dụ như một studio chuyên nghiệp hoặc một cảnh ngoài trời điện ảnh.'}"

**QUY TRÌNH THỰC HIỆN:**
1.  **Hiểu rõ yêu cầu:** Đọc kỹ mô tả của người dùng để nắm bắt bối cảnh, trang phục, hành động, và phong cách mới mà họ mong muốn.
2.  **Tập trung vào bối cảnh mới:** Prompt bạn tạo ra sẽ chỉ mô tả CẢNH MỚI. KHÔNG mô tả lại người hay khuôn mặt trong ảnh gốc. Hệ thống sẽ tự động lấy khuôn mặt từ ảnh.
3.  **Thêm chi tiết chuyên nghiệp:** Nâng cấp mô tả của người dùng bằng cách thêm các thuật ngữ nhiếp ảnh chuyên sâu để đảm bảo kết quả cuối cùng có chất lượng cao nhất. Bao gồm:
    -   **Ánh sáng:** (ví dụ: soft studio lighting, golden hour, dramatic cinematic lighting, rim lighting).
    -   **Góc máy & Ống kính:** (ví dụ: full-body shot, medium shot, shot on 85mm f/1.4 lens).
    -   **Phong cách nghệ thuật:** (ví dụ: hyperrealistic, photorealistic, cinematic, fashion editorial).
    -   **Chất lượng & Chi tiết:** (highly detailed, intricate details, 8K, sharp focus).
4.  **Viết Prompt Cuối Cùng:** Trả về một prompt duy nhất, bằng tiếng Việt, mạch lạc, chỉ tập trung vào việc mô tả bối cảnh và phong cách mới.

**PROMPT HOÀN THIỆN:**`;

        for (const file of imageFiles) {
            parts.push(await imageToPart(file));
        }
        parts.push({ text: instruction });

    } else {
        instruction = `Bạn là một chuyên gia tạo prompt (prompt engineer) cho các hệ thống AI tạo ảnh.
Người dùng đã cung cấp một ý tưởng đơn giản. Nhiệm vụ của bạn là phát triển ý tưởng đó thành một prompt hoàn chỉnh, chuyên nghiệp, và có độ chi tiết cao để tạo ra một hình ảnh CHẤT LƯỢNG CAO NHẤT, như một tác phẩm nghệ thuật thực thụ.

**Ý tưởng gốc của người dùng:** "${userPrompt}"

**YÊU CẦU:**
1.  **Mở rộng ý tưởng:** Thêm vào các chi tiết cụ thể về bối cảnh, hành động, cảm xúc, và không khí của bức ảnh.
2.  **Thêm chi tiết kỹ thuật chuyên nghiệp:** Bổ sung các thuật ngữ nhiếp ảnh và nghệ thuật để định hướng cho AI, ví dụ:
    -   **Ánh sáng:** (soft studio lighting, golden hour, dramatic cinematic lighting, volumetric light, rim lighting).
    -   **Góc máy & Ống kính:** (wide-angle shot, close-up portrait, shot on 85mm f/1.4 lens, Dutch angle).
    -   **Phong cách nghệ thuật:** (hyperrealistic, photorealistic, cinematic, octane render, unreal engine, digital painting).
    -   **Chất lượng & Chi tiết:** (highly detailed, intricate details, 8K, sharp focus, professional photography).
3.  **Viết Prompt Cuối Cùng:** Trả về một prompt duy nhất, bằng tiếng Việt, mạch lạc và hấp dẫn.

**PROMPT HOÀN THIỆN CHUYÊN NGHIỆP:**`;
        parts.push({ text: instruction });
    }

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: { parts },
        });

        return response.text.trim();
    } catch (error) {
        console.error("Lỗi khi hoàn thiện prompt:", error);
        throw new Error("Không thể hoàn thiện prompt. Vui lòng thử lại.");
    }
};

export const describeImage = async (imageFile: File): Promise<string> => {
    const ai = getAiClient();
    const model = 'gemini-2.5-flash';

    const prompt = `Bạn là một AI chuyên phân tích tư thế. Nhiệm vụ của bạn là xem xét hình ảnh được cung cấp và chỉ mô tả **TƯ THẾ và DÁNG ĐỨNG/NGỒI** của nhân vật chính. Bỏ qua mọi chi tiết khác như: khuôn mặt, quần áo, bối cảnh, ánh sáng, màu sắc, và **GIỚI TÍNH**. Chỉ tập trung vào ngôn ngữ cơ thể.

Ví dụ: "một người đứng thẳng, hai tay khoanh trước ngực", "nhân vật ngồi trên ghế, chân bắt chéo, tay đặt lên đùi", "một người đang bước đi, nhìn sang bên phải".

Hãy cung cấp một mô tả ngắn gọn, chính xác, và **phi giới tính** về tư thế của nhân vật trong ảnh.`;

    try {
        const imagePart = await imageToPart(imageFile);
        const textPart = { text: prompt };

        const response = await ai.models.generateContent({
            model: model,
            contents: { parts: [imagePart, textPart] },
        });

        return response.text.trim();
    } catch (error) {
        console.error("Lỗi khi mô tả ảnh:", error);
        throw new Error("Không thể phân tích và mô tả ảnh. Vui lòng thử lại.");
    }
};

export const describeCharacterAndOutfit = async (imageFiles: File[]): Promise<string> => {
    if (imageFiles.length === 0) {
        return "";
    }

    const ai = getAiClient();
    const model = 'gemini-2.5-flash';

    const prompt = `Bạn là một chuyên gia phân tích thời trang và nhân vật. Nhiệm-vụ của bạn là xem xét các hình ảnh được cung cấp và tạo ra một mô tả chi tiết, duy nhất về **NHÂN VẬT và TRANG PHỤC**. Hãy tổng hợp thông tin từ tất cả các ảnh để đưa ra mô tả toàn diện nhất.
    **Yêu cầu chi tiết:**
    1.  **Khuôn mặt & Tóc:** Mô tả các đặc điểm trên khuôn mặt (mắt, mũi, môi), kiểu tóc, màu tóc.
    2.  **Trang phục:** Mô tả chi tiết từng món đồ (áo, quần, váy), bao gồm kiểu dáng, chất liệu, màu sắc, và họa tiết.
    3.  **Vóc dáng:** Mô tả sơ lược về vóc dáng của người đó.
    4.  **Phong cách tổng thể:** Đưa ra nhận xét về phong cách chung (ví dụ: thanh lịch, năng động, cổ điển).
    Hãy trả về một đoạn văn duy nhất, mạch lạc.`;

    try {
        const parts: any[] = [];
        for (const file of imageFiles) {
            parts.push(await imageToPart(file));
        }
        parts.push({ text: prompt });

        const response = await ai.models.generateContent({
            model: model,
            contents: { parts },
        });

        return response.text.trim();
    } catch (error) {
        console.error("Lỗi khi mô tả nhân vật và trang phục:", error);
        throw new Error("Không thể phân tích và mô tả ảnh. Vui lòng thử lại.");
    }
};

export const generateAdCopy = async (productName: string, productDescription: string): Promise<string[]> => {
    const ai = getAiClient();
    if (!productName && !productDescription) {
        throw new Error("Cần có tên hoặc mô tả sản phẩm để tạo nội dung.");
    }
    const model = 'gemini-2.5-flash';
    const prompt = `Bạn là một chuyên gia viết nội dung quảng cáo. Dựa vào thông tin sản phẩm sau:
- Tên sản phẩm: ${productName}
- Mô tả: ${productDescription}

Hãy tạo ra 5 câu slogan/content quảng cáo ngắn gọn, hấp dẫn, và độc đáo. Các câu phải khác biệt nhau về phong cách (ví dụ: sang trọng, hài hước, kêu gọi hành động, tập trung vào lợi ích).
YÊU CẦU: Trả về kết quả dưới dạng một JSON array chứa các chuỗi string. Ví dụ: ["Slogan 1", "Slogan 2", "Slogan 3", "Slogan 4", "Slogan 5"]`;

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.STRING,
                    },
                },
            },
        });
        
        const jsonText = response.text.trim();
        const suggestions = JSON.parse(jsonText);
        
        if (Array.isArray(suggestions) && suggestions.every(s => typeof s === 'string')) {
            return suggestions;
        } else {
            throw new Error("Định dạng phản hồi từ AI không hợp lệ.");
        }
    } catch (error) {
        console.error("Lỗi khi tạo nội dung quảng cáo:", error);
        throw new Error("Không thể tạo nội dung quảng cáo. Vui lòng thử lại.");
    }
};

export const generateAndEditImages = async (options: SimpleGenerationOptions): Promise<string[]> => {
    const ai = getAiClient();
    const { referenceImage, prompt, model, aspectRatio, imageCount, quality, imageStyle } = options;

    if (!prompt && !referenceImage) {
        throw new Error('Mô tả hoặc ảnh tham chiếu là bắt buộc.');
    }

    // Image-to-image / Editing mode
    if (referenceImage) {
        const filteredPrompt = await filterFaceAndAgeDescriptions(prompt);

        const selectedStyle = ADVANCED_STYLE_OPTIONS
            .flatMap(group => group.options)
            .find(style => style.value === imageStyle);

        const styleLabel = selectedStyle ? selectedStyle.label : imageStyle;
        const styleDescription = selectedStyle ? selectedStyle.description : 'Phong cách do người dùng lựa chọn.';

        const finalPrompt = `**Nhiệm vụ: Chỉnh sửa ảnh theo phong cách.**
- **Mô tả yêu cầu gốc:** ${filteredPrompt || 'Không có mô tả cụ thể, hãy áp dụng phong cách một cách sáng tạo để làm đẹp ảnh.'}
- **Phong cách cần áp dụng:** ${styleLabel} (${styleDescription})
- **Chất lượng đầu ra:** Nâng cấp ảnh lên chất lượng ${quality}, đảm bảo chi tiết sắc nét.
- **Quy tắc quan trọng:** Áp dụng phong cách lên toàn bộ ảnh (bối cảnh, ánh sáng, màu sắc) nhưng PHẢI TUÂN THỦ TUYỆT ĐỐI QUY TẮC CỐ ĐỊNH về việc bảo toàn 100% khuôn mặt và đặc điểm nhận dạng từ ảnh gốc. KHÔNG THAY ĐỔI CẤU TRÚC KHUÔN MẶT.`;
        
        const parts: any[] = [];
        parts.push(await imageToPart(referenceImage));
        parts.push({ text: finalPrompt });

        const generatedImages: string[] = [];
        for (let i = 0; i < imageCount; i++) {
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash-image', // Force this model for editing
                contents: { parts },
                config: {
                    systemInstruction: IMMUTABLE_CORE_RULES,
                    responseModalities: [Modality.IMAGE],
                },
            });

            const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
            if (imagePart?.inlineData) {
                const base64ImageBytes: string = imagePart.inlineData.data;
                const imageUrl = `data:${imagePart.inlineData.mimeType};base64,${base64ImageBytes}`;
                generatedImages.push(imageUrl);
            } else {
                console.warn("No image found in part of response for an editing call");
            }
        }
        if (generatedImages.length === 0) {
             throw new Error('Không thể tạo ảnh. Vui lòng thử lại.');
        }
        return generatedImages;

    } else { // Text-to-image mode
        const selectedStyle = ADVANCED_STYLE_OPTIONS
            .flatMap(group => group.options)
            .find(style => style.value === imageStyle);

        const styleLabel = selectedStyle ? selectedStyle.label : imageStyle;
        const styleDescription = selectedStyle ? selectedStyle.description : 'Phong cách do người dùng lựa chọn.';
        
        const finalPrompt = `**YÊU CẦU HÌNH ẢNH:**\n${prompt}
        \n\n**PHONG CÁCH YÊU CẦU:**
- Tên phong cách: ${styleLabel}
- Mô tả chi tiết: ${styleDescription}
- Chất lượng: ${quality}`;
            
        if (model === ImageModel.IMAGEN_4) {
            const imagenPrompt = `${SIMPLE_RULES_FOR_IMAGEN}\n\n${finalPrompt}`;
            const response = await ai.models.generateImages({
                model: 'imagen-4.0-generate-001',
                prompt: imagenPrompt,
                config: {
                    numberOfImages: imageCount,
                    outputMimeType: 'image/jpeg',
                    aspectRatio: aspectRatio,
                },
            });
            return response.generatedImages.map(img => `data:image/jpeg;base64,${img.image.imageBytes}`);
        } else {
            // Text-to-image with Gemini Flash Image (Nano Banana)
            const generatedImages: string[] = [];
            for (let i = 0; i < imageCount; i++) {
                const response = await ai.models.generateContent({
                    model: 'gemini-2.5-flash-image',
                    contents: { parts: [{ text: finalPrompt }] },
                    config: {
                        systemInstruction: IMMUTABLE_CORE_RULES,
                        responseModalities: [Modality.IMAGE],
                    },
                });

                const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
                if (imagePart?.inlineData) {
                    const base64ImageBytes: string = imagePart.inlineData.data;
                    const imageUrl = `data:${imagePart.inlineData.mimeType};base64,${base64ImageBytes}`;
                    generatedImages.push(imageUrl);
                } else {
                    console.warn("No image found in part of response for a generation call");
                }
            }
            if (generatedImages.length === 0) {
                 throw new Error('Không thể tạo ảnh. Vui lòng thử lại.');
            }
            return generatedImages;
        }
    }
};

export const generateImageFromMultipleInputs = async (options: MultiModalGenerationOptions): Promise<string[]> => {
    const ai = getAiClient();
    const { images, prompt, userText, imageCount, quality, model } = options;
    if (images.length === 0) {
      throw new Error('Cần có ít nhất một ảnh để thực hiện thao tác này.');
    }

    let finalUserText = userText || '';
    if (finalUserText) {
        finalUserText = await filterFaceAndAgeDescriptions(finalUserText);
    }
    
    // Replace placeholder with the filtered user text.
    let finalPrompt = prompt.replace('{USER_TEXT}', finalUserText);
    finalPrompt += `\n\n**YÊU CẦU CHẤT LƯỢNG:** Xuất ảnh cuối cùng ở độ phân giải và chất lượng ${quality}. Đảm bảo mọi chi tiết đều sắc nét, không bị mờ hay vỡ hạt.`;
      
    const parts: any[] = [];
    for (const image of images) {
        parts.push(await imageToPart(image));
    }
    parts.push({ text: finalPrompt });
  
    const generatedImages: string[] = [];
    for (let i = 0; i < imageCount; i++) {
        const response = await ai.models.generateContent({
            model: model || 'gemini-2.5-flash-image', 
            contents: { parts },
            config: {
                systemInstruction: IMMUTABLE_CORE_RULES,
                responseModalities: [Modality.IMAGE],
            },
        });
  
        const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
        if (imagePart?.inlineData) {
            const base64ImageBytes: string = imagePart.inlineData.data;
            const imageUrl = `data:${imagePart.inlineData.mimeType};base64,${base64ImageBytes}`;
            generatedImages.push(imageUrl);
        } else {
            console.warn("Không tìm thấy ảnh trong phản hồi cho tác vụ tạo ảnh đa phương thức.");
        }
    }
    if (generatedImages.length === 0) {
         throw new Error('Tạo ảnh thất bại. Không có ảnh nào được tạo ra.');
    }
    return generatedImages;
}


export const generateAdImages = async (options: GenerationOptions): Promise<string[]> => {
    const ai = getAiClient();
    
    const selectedStyle = ADVANCED_STYLE_OPTIONS
        .flatMap(group => group.options)
        .find(style => style.value === options.imageStyle);

    const styleLabel = selectedStyle ? selectedStyle.label : options.imageStyle;
    const styleDescription = selectedStyle ? selectedStyle.description : 'Phong cách do người dùng lựa chọn.';

    let filteredUserPrompt = options.prompt;
    if (options.referenceImage) {
        filteredUserPrompt = await filterFaceAndAgeDescriptions(options.prompt);
    }
    
    let creativePrompt = '';
    const componentImages = [
        { file: options.outfitImage, name: 'trang phục' },
        { file: options.accessoryImage, name: 'phụ kiện' },
        { file: options.handheldProductImage, name: 'sản phẩm cầm tay' },
    ];
    const activeComponents = componentImages.filter(c => c.file);

    if (options.styleTemplateImage) {
        let componentInstructions = '';
        if (activeComponents.length > 0) {
            componentInstructions = `
3.  **Trang bị cho Nhân vật:**
    -   Lấy nhân vật từ ẢNH GỐC và trang bị cho họ các thành phần sau:
        ${activeComponents.map(c => `- **${c.name.toUpperCase()}:** Lấy ${c.name} từ ảnh thành phần tương ứng.`).join('\n        ')}
    -   Đảm bảo trang phục và phụ kiện vừa vặn một cách tự nhiên, đúng tỷ lệ.
`;
        }

        creativePrompt = `Bạn là một chuyên gia thiết kế hình ảnh quảng cáo và đạo diễn nghệ thuật AI đỉnh cao. Nhiệm vụ của bạn là tạo ra một bức ảnh quảng cáo hoàn hảo bằng cách kết hợp nhiều nguồn ảnh theo một quy trình chuyên nghiệp.

**Nhiệm vụ: Dựng cảnh quảng cáo bằng cách ghép nhân vật vào mẫu bối cảnh.**

**QUY TRÌNH THỰC HIỆN:**

1.  **Phân tích & Dọn dẹp ẢNH MẪU (ảnh thứ hai - Template Image):**
    -   **HÀNH ĐỘNG BẮT BUỘC:** Xác định và **XÓA BỎ HOÀN TOÀN** nhân vật chính trong ảnh này. Phục hồi lại phần nền bị che khuất một cách tự nhiên và liền mạch.
    -   **KẾT QUẢ PHẢI LÀ:** Một "sân khấu trống", chỉ chứa phông nền, ánh sáng, và bố cục gốc.
    -   **CẢNH BÁO QUAN TRỌNG:** TUYỆT ĐỐI KHÔNG "GHI NHỚ" hay TÁI TẠO LẠI nhân vật đã bị xóa. Bất kỳ sự tái tạo nào của nhân vật cũ đều là một lỗi nghiêm trọng.

2.  **Phân tích & Tách nền ẢNH GÓC (ảnh đầu tiên - Reference Image):**
    -   Xác định và **TÁCH NỀN** nhân vật chính một cách hoàn hảo.
    -   **QUY TẮC BẤT BIẾN:** Giữ nguyên 100% khuôn mặt, vóc dáng và mọi đặc điểm nhận dạng gốc của nhân vật này theo chỉ dẫn sinh trắc học.
${componentInstructions}
4.  **Dựng Cảnh & Tạo Dáng Chuyên Nghiệp:**
    -   Đặt nhân vật (đã được trang bị đầy đủ từ bước 3) vào "sân khấu trống" đã chuẩn bị ở bước 1.
    -   **NĂNG LỰC CỐT LÕI (HÀNH ĐỘNG NHƯ MỘT GIÁM ĐỐC SÁNG TẠO):**
        -   **Tự động tạo dáng:** Thay vì sao chép tư thế cũ, hãy sáng tạo một **TƯ THẾ TẠO DÁNG HOÀN TOÀN MỚI** cho nhân vật. Tư thế này phải chuyên nghiệp, cuốn hút, và phù hợp với một chiến dịch quảng cáo đẳng cấp (ví dụ: tư thế trong tạp chí thời trang, quảng cáo thương hiệu lớn).
        -   **Bố cục thông minh:** Tự động xác định vị trí tốt nhất cho nhân vật trong bối cảnh để tạo ra một bố cục hài hòa, mạnh mẽ và thu hút thị giác.
        -   **Hòa hợp tuyệt đối:** Điều chỉnh ánh sáng, bóng đổ, tông màu và **TỶ LỆ KÍCH THƯỚC** của nhân vật để hòa hợp liền mạch và chân thực tuyệt đối với môi trường mới. Nhân vật phải trông như đang thực sự ở đó.
    -   ${filteredUserPrompt.trim() ? `**HƯỚNG DẪN BỔ SUNG TỪ NGƯỜI DÙNG:** ${filteredUserPrompt}` : "**LƯU Ý:** Vì người dùng không cung cấp mô tả, toàn bộ phần tạo dáng và bố cục đều do bạn quyết định dựa trên chuyên môn của một chuyên gia."}

**YÊU CẦU ĐẦU RA:**
-   Xuất ảnh với chất lượng ${options.quality} và tỷ lệ ${options.aspectRatio}.
-   Mọi yếu tố phải hội tụ để tạo ra một bức ảnh quảng cáo đẳng cấp thế giới, không có viền ghép, không sai lệch, chân thực như được chụp bởi nhiếp ảnh gia chuyên nghiệp.`;

    } else if (activeComponents.length > 0 && options.referenceImage) {
        creativePrompt = `Bạn là một chuyên gia thiết kế hình ảnh quảng cáo và prompt engineer đỉnh cao. Nhiệm vụ của bạn là tạo ra một bức ảnh quảng cáo chuyên nghiệp bằng cách kết hợp các hình ảnh được cung cấp và nâng cao ý tưởng của người dùng.

**BƯỚC 1: ĐỒNG BỘ HÓA CÁC THÀNH PHẦN (QUAN TRỌNG NHẤT)**
1.  **Nhân vật chính:** Lấy nhân vật từ 'ảnh gốc' (ảnh tham chiếu). Giữ lại **TUYỆT ĐỐI 100%** khuôn mặt, biểu cảm, và vóc dáng.
2.  **Kết hợp:**
    ${activeComponents.map(c => `- **${c.name.toUpperCase()}:** Lấy chính xác ${c.name} từ ảnh thành phần tương ứng và trang bị cho nhân vật chính một cách tự nhiên.`).join('\n    ')}
3.  **Hoàn thiện nhân vật:** Đảm bảo tất cả các thành phần được kết hợp liền mạch, đúng tỷ lệ, và hòa hợp về ánh sáng.

**BƯỚC 2: DỰNG CẢNH VÀ TẠO DÁNG**
Sau khi đã có nhân vật hoàn chỉnh, hãy đặt họ vào một bối cảnh quảng cáo và tạo dáng dựa trên mô tả sau:
- **Mô tả của người dùng:** ${filteredUserPrompt || 'Người dùng không cung cấp mô tả cụ thể. Hãy tự động tạo một bối cảnh studio tối giản hoặc ngoài trời sang trọng, đồng thời sáng tạo một tư thế tạo dáng chuyên nghiệp cho nhân vật.'}
- **Yêu cầu (QUAN TRỌNG):**
    - Dựa vào mô tả trên để xác định cả **bối cảnh** (phông nền, ánh sáng) và **tư thế tạo dáng** cho nhân vật.
    - Nếu mô tả không có chi tiết về tư thế, hãy hành động như một đạo diễn nghệ thuật: tạo ra một **TƯ THẾ HOÀN TOÀN MỚI**, chuyên nghiệp và phù hợp với quảng cáo.
    - **TUYỆT ĐỐI KHÔNG** sao chép tư thế từ ảnh gốc.
- **Thông tin bổ sung:**
    - **Sản phẩm:** ${options.productName} - ${options.productDescription}
    - **Phong cách:** ${styleLabel} (${styleDescription})

**BƯỚC 3: ÁP DỤNG KỸ THUẬT NHIẾP ẢNH ĐỈNH CAO (BẮT BUỘC)**
Hãy tự động tính toán và áp dụng các yếu tố sau để tạo ra một bức ảnh hoàn hảo:
-   **Ánh sáng (Lighting):** Thiết lập ánh sáng chuyên nghiệp (ví dụ: softbox studio lighting, golden hour natural light, cinematic rim lighting) để tôn lên vẻ đẹp của nhân vật và sản phẩm.
-   **Ống kính & Khẩu độ (Lens & Aperture):** Mô phỏng ảnh được chụp từ ống kính cao cấp (ví dụ: 85mm f/1.4 hoặc 50mm f/1.2) để tạo ra độ sâu trường ảnh (bokeh) đẹp mắt và làm nổi bật chủ thể.
-   **Bố cục (Composition):** Sử dụng các quy tắc bố cục mạnh mẽ như quy tắc 1/3, đường dẫn, hoặc đối xứng để tạo ra một khung hình hấp dẫn.
-   **Chi tiết & Chất lượng:** Kết quả cuối cùng phải có độ chi tiết cực cao, sắc nét, màu sắc chân thực, và đạt chất lượng ${options.quality}.

Tóm lại, hãy kết hợp các hình ảnh, hiểu ý tưởng, và sau đó hành động như một nhiếp ảnh gia và giám đốc sáng tạo để tạo ra một tác phẩm quảng cáo đỉnh cao.`;

    } else {
        creativePrompt = `Bạn là một AI tạo ảnh chuyên nghiệp, hoạt động với vai trò của một "prompt engineer" hàng đầu. Nhiệm vụ của bạn là lấy ý tưởng đơn giản từ người dùng và tự động nâng cấp nó thành một prompt chi tiết, chuyên nghiệp để tạo ra hình ảnh quảng cáo có chất lượng cao nhất.

**Ý TƯỞNG GỐC CỦA NGƯỜI DÙNG:**
"${filteredUserPrompt || 'Tạo một hình ảnh quảng cáo đẹp và chuyên nghiệp.'}"

**QUÁ TRÌNH NÂNG CẤP VÀ THỰC THI PROMPT CỦA BẠN:**

1.  **Phân tích & Mở rộng:** Dựa trên ý tưởng gốc và phong cách "${styleLabel}", hãy mở rộng mô tả với các chi tiết sống động về bối cảnh, hành động của nhân vật (nếu có), và cảm xúc tổng thể.
2.  **Tự động áp dụng Kỹ thuật Nhiếp ảnh Chuyên sâu:** Bổ sung các thuật ngữ sau vào quá trình tạo ảnh để đảm bảo chất lượng đẳng cấp:
    -   **Ánh sáng (Lighting):** Lựa chọn và áp dụng một hệ thống ánh sáng phù hợp (ví dụ: soft studio lighting, dramatic cinematic lighting, natural window light, golden hour).
    -   **Góc máy & Ống kính (Camera & Lens):** Xác định góc chụp hiệu quả (ví dụ: medium shot, full-body shot, eye-level) và mô phỏng hiệu ứng của một ống kính chuyên nghiệp (ví dụ: 85mm f/1.4 lens để tạo bokeh đẹp, hoặc 35mm để có góc nhìn rộng hơn).
    -   **Phong cách nghệ thuật (Art Style):** Tuân thủ nghiêm ngặt phong cách "${styleLabel} (${styleDescription})".
    -   **Chất lượng & Chi tiết (Quality & Details):** Đảm bảo hình ảnh cuối cùng có độ chân thật, chi tiết cao, sắc nét (hyper-detailed, sharp focus), và đạt độ phân giải ${options.quality}.

**KẾT QUẢ CUỐI CÙNG:**
Tạo ra một bức ảnh quảng cáo hoàn hảo, hội tụ đủ các yếu tố của một tác phẩm chuyên nghiệp, dựa trên sự nâng cấp thông minh từ ý tưởng ban đầu của người dùng.`;
    }
    
    if (options.referenceImage) {
        const parts: any[] = [];
        parts.push(await imageToPart(options.referenceImage));
        if (options.styleTemplateImage) parts.push(await imageToPart(options.styleTemplateImage));
        if (options.outfitImage) parts.push(await imageToPart(options.outfitImage));
        if (options.accessoryImage) parts.push(await imageToPart(options.accessoryImage));
        if (options.handheldProductImage) parts.push(await imageToPart(options.handheldProductImage));
        
        parts.push({ text: creativePrompt });
        
        const generatedImages: string[] = [];
        for (let i = 0; i < options.imageCount; i++) {
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: { parts },
                config: {
                    systemInstruction: IMMUTABLE_CORE_RULES,
                    responseModalities: [Modality.IMAGE],
                },
            });

            const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
            if (imagePart?.inlineData) {
                const base64ImageBytes: string = imagePart.inlineData.data;
                const imageUrl = `data:${imagePart.inlineData.mimeType};base64,${base64ImageBytes}`;
                generatedImages.push(imageUrl);
            } else {
                console.warn("No image found in part of response for an editing call");
            }
        }
        if (generatedImages.length === 0) {
             throw new Error('Image generation failed to produce any images.');
        }
        return generatedImages;

    } else { 
        // Text-to-image generation mode
        if (options.model === ImageModel.IMAGEN_4) {
            const finalPrompt = `${SIMPLE_RULES_FOR_IMAGEN}\n\n${creativePrompt}`;
            const response = await ai.models.generateImages({
                model: 'imagen-4.0-generate-001',
                prompt: finalPrompt,
                config: {
                    numberOfImages: options.imageCount,
                    outputMimeType: 'image/jpeg',
                    aspectRatio: options.aspectRatio,
                },
            });
            
            return response.generatedImages.map(img => `data:image/jpeg;base64,${img.image.imageBytes}`);
        } else {
            // Text-to-image with Gemini Flash Image (Nano Banana)
            const generatedImages: string[] = [];
            for (let i = 0; i < options.imageCount; i++) {
                const response = await ai.models.generateContent({
                    model: 'gemini-2.5-flash-image',
                    contents: { parts: [{ text: creativePrompt }] },
                    config: {
                        systemInstruction: IMMUTABLE_CORE_RULES,
                        responseModalities: [Modality.IMAGE],
                    },
                });

                const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
                if (imagePart?.inlineData) {
                    const base64ImageBytes: string = imagePart.inlineData.data;
                    const imageUrl = `data:${imagePart.inlineData.mimeType};base64,${base64ImageBytes}`;
                    generatedImages.push(imageUrl);
                } else {
                    console.warn("No image found in part of response for a generation call");
                }
            }
            if (generatedImages.length === 0) {
                 throw new Error('Image generation failed to produce any images.');
            }
            return generatedImages;
        }
    }
};


export const generatePostsFromImage = async (imageFile: File): Promise<string[]> => {
    const ai = getAiClient();
    const model = 'gemini-2.5-flash';
    const prompt = `Từ ảnh này, tạo cho tôi 5 bài viết dài để đăng Facebook có nội dung phù hợp với ảnh, với phong cách thả thính nhẹ nhàng, dễ thương. Mỗi bài viết bắt đầu bằng một icon phù hợp. YÊU CẦU: Trả về kết quả dưới dạng một JSON array chứa 5 chuỗi string.`;
    
    try {
        const imagePart = await imageToPart(imageFile);
        const textPart = { text: prompt };

        const response = await ai.models.generateContent({
            model: model,
            contents: { parts: [imagePart, textPart] },
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                },
            },
        });

        const jsonText = response.text.trim();
        const posts = JSON.parse(jsonText);
        if (Array.isArray(posts) && posts.every(p => typeof p === 'string')) {
            return posts;
        } else {
            throw new Error("Định dạng phản hồi từ AI không hợp lệ.");
        }
    } catch (error) {
        console.error("Lỗi khi tạo bài viết từ ảnh:", error);
        throw new Error("Không thể tạo bài viết từ ảnh. Vui lòng thử lại.");
    }
};

export const generatePostsFromTopic = async (topic: string, genders: string[]): Promise<AiContentTopicResult[]> => {
    const ai = getAiClient();
    const model = 'gemini-2.5-flash';
    const genderPrompt = genders.length > 0 ? `Nhân vật chính trong ảnh là ${genders.join(' và ')}.` : '';

    const prompt = `Từ chủ đề "${topic}", tạo cho tôi 5 bài viết dài phù hợp để đăng lên Facebook. Mỗi bài viết bắt đầu bằng một icon phù hợp.
Sau mỗi bài viết, tạo một prompt tạo ảnh phù hợp để đưa vào các công cụ AI tạo hình ảnh. Prompt phải bao gồm cả phiên bản tiếng Anh và phiên bản dịch sang tiếng Việt.
${genderPrompt}
Trong prompt, hãy ưu tiên bối cảnh và hình ảnh Việt Nam.
YÊU CẦU: Trả về kết quả dưới dạng một JSON array, mỗi phần tử là một object có 3 key: "post" (string), "prompt_en" (string), và "prompt_vi" (string).`;

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            post: { type: Type.STRING },
                            prompt_en: { type: Type.STRING },
                            prompt_vi: { type: Type.STRING },
                        },
                        required: ['post', 'prompt_en', 'prompt_vi'],
                    },
                },
            },
        });
        
        const jsonText = response.text.trim();
        const results = JSON.parse(jsonText);
        
        // Basic validation
        if (Array.isArray(results) && results.every(r => 'post' in r && 'prompt_en' in r && 'prompt_vi' in r)) {
            return results;
        } else {
            throw new Error("Định dạng phản hồi từ AI không hợp lệ.");
        }
    } catch (error) {
        console.error("Lỗi khi tạo bài viết từ chủ đề:", error);
        throw new Error("Không thể tạo bài viết từ chủ đề. Vui lòng thử lại.");
    }
};

export const generateVideoScript = async (
    idea: string,
    duration: string,
    style: string,
    referenceImage: File | null,
    scriptTargetModel: string
): Promise<VideoScriptResult> => {
    const ai = getAiClient();
    const model = 'gemini-2.5-flash';

    const prompt = `BẠN LÀ MỘT CHUYÊN GIA VIẾT KỊCH BẢN VÀ PROMPT ENGINEER HÀNG ĐẦU.
Nhiệm vụ của bạn là biến những ý tưởng đơn giản thành kịch bản video chi tiết, với các prompt tạo sinh (generative prompts) được tối ưu.

**YÊU CẦU ĐỊNH DẠNG PROMPT JSON (CỰC KỲ QUAN TRỌNG):**
Mỗi prompt được tạo ra (\`image_prompt\`, \`video_prompt\` trong mỗi cảnh, và \`prompt\` trong mỗi \`character_image_prompts\`) BẮT BUỘC phải là một **CHUỖI (STRING) chứa một đối tượng JSON hợp lệ**.

Đối tượng JSON này phải có cấu trúc như sau:
{
  "task": "image_generation" hoặc "video_generation",
  "model": "${scriptTargetModel}",
  "title": "tiêu_đề_ngắn_gọn_bằng_tiếng_Anh",
  "description": "mô_tả_chi_tiết_bằng_tiếng_Anh_cho_cảnh_hoặc_nhân_vật",
  "style": "các_từ_khóa_phong_cách_bằng_tiếng_Anh_cách_nhau_bằng_dấu_phẩy, bao gồm các từ khóa chất lượng cao như 8K, cinematic, sharp focus"
}

-   **QUAN TRỌNG:** Giá trị cho trường \`"model"\` trong JSON phải là **"${scriptTargetModel}"** cho các tác vụ video, và một model ảnh phù hợp (như "imagen-4.0-generate-001") cho các tác vụ ảnh.
-   **\`video_prompt\`:** Trường \`description\` phải tổng hợp TOÀN BỘ thông tin của cảnh (hành động, bối cảnh, góc máy) thành một đoạn văn tiếng Anh duy nhất.
-   **\`character_image_prompts\` -> \`prompt\`:** Trường \`description\` phải tập trung mô tả chi tiết ngoại hình, cảm xúc của nhân vật.
-   **\`final_video_prompt\`:** Vẫn là một chuỗi prompt tổng hợp duy nhất bằng tiếng Anh, KHÔNG phải JSON.

**CÁC QUY TẮC CHUNG:**
-   Nếu có "Ảnh tham chiếu" đầu vào, BẮT BUỘC giữ lại 100% khuôn mặt và đặc điểm của người trong ảnh cho nhân vật chính.
-   Phân bổ tổng thời lượng video vào từng phân cảnh một cách hợp lý (\`duration_seconds\`).
-   Trả về kết quả dưới dạng một cấu trúc JSON duy nhất, không có bất kỳ văn bản nào khác.

---
**Dữ liệu người dùng:**
- Ý tưởng: "${idea}"
- Thời lượng: "${duration || 'Khoảng 1-2 phút'}"
- Phong cách/Thể loại: "${style}"
---

Hãy tạo ra kịch bản hoàn chỉnh theo cấu trúc JSON được định nghĩa.`;

    const schema = {
        type: Type.OBJECT,
        properties: {
            title: { type: Type.STRING, description: "Tiêu đề hấp dẫn cho kịch bản." },
            logline: { type: Type.STRING, description: "Một câu tóm tắt cốt truyện chính." },
            characters: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        name: { type: Type.STRING, description: "Tên nhân vật." },
                        description: { type: Type.STRING, description: "Mô tả ngắn về ngoại hình, tính cách của nhân vật." },
                    },
                    required: ['name', 'description']
                }
            },
            scenes: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        scene_number: { type: Type.INTEGER, description: "Số thứ tự của phân cảnh." },
                        setting: { type: Type.STRING, description: "Bối cảnh (NỘI CẢNH/NGOẠI CẢNH. ĐỊA ĐIỂM - NGÀY/ĐÊM)." },
                        duration_seconds: { type: Type.INTEGER, description: "Thời lượng ước tính của phân cảnh này, tính bằng giây." },
                        action: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Mô tả hành động, diễn biến trong cảnh." },
                        dialogue: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    character: { type: Type.STRING, description: "Nhân vật nói." },
                                    line: { type: Type.STRING, description: "Lời thoại của nhân vật." },
                                },
                                required: ['character', 'line']
                            }
                        },
                        camera_shots: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Các góc máy đề xuất (Vd: CLOSE UP, WIDE SHOT)." },
                        sound_effects: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Các hiệu ứng âm thanh quan trọng (Vd: Tiếng chuông điện thoại reo)." },
                        image_prompt: { type: Type.STRING, description: "Một CHUỖI chứa đối tượng JSON để tạo hình ảnh cho cảnh. Cấu trúc: {task, model, title, description, style}." },
                        video_prompt: { type: Type.STRING, description: "Một CHUỖI chứa đối tượng JSON để tạo video cho cảnh. Cấu trúc: {task, model, title, description, style}." },
                    },
                    required: ['scene_number', 'setting', 'duration_seconds', 'action', 'dialogue', 'camera_shots', 'sound_effects', 'image_prompt', 'video_prompt']
                }
            },
            final_video_prompt: { type: Type.STRING, description: "Một prompt tổng hợp, chi tiết bằng tiếng Anh để tạo toàn bộ video từ kịch bản này." },
            character_image_prompts: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        character_name: { type: Type.STRING, description: "Tên nhân vật." },
                        prompt: { type: Type.STRING, description: "Một CHUỖI chứa đối tượng JSON để tạo ảnh nhân vật. Cấu trúc: {task, model, title, description, style}." },
                    },
                    required: ['character_name', 'prompt']
                }
            },
        },
        required: ['title', 'logline', 'characters', 'scenes', 'final_video_prompt', 'character_image_prompts']
    };

    const parts: any[] = [{ text: prompt }];
    if (referenceImage) {
        parts.unshift(await imageToPart(referenceImage));
        parts.push({text: "LƯU Ý QUAN TRỌNG: Có một ảnh tham chiếu đã được tải lên. BẮT BUỘC phải sử dụng khuôn mặt và đặc điểm nhận dạng từ ảnh này cho nhân vật chính."})
    }

    const response = await ai.models.generateContent({
        model,
        contents: { parts },
        config: {
            responseMimeType: 'application/json',
            responseSchema: schema,
        },
    });

    const jsonText = response.text.trim();
    const result = JSON.parse(jsonText);
    if (result && result.title && result.scenes) {
        return result as VideoScriptResult;
    } else {
        throw new Error("Định dạng phản hồi từ AI không hợp lệ.");
    }
};

export const generateImageFromPrompt = async (
    prompt: string, 
    quality: ImageQuality, 
    aspectRatio: AspectRatio
): Promise<string> => {
    const ai = getAiClient();
    
    let finalPrompt = prompt;
     try {
        // Check if the prompt is a JSON string
        const parsedPrompt = JSON.parse(prompt);
        if (parsedPrompt.description && parsedPrompt.style) {
             finalPrompt = `${parsedPrompt.description}, ${parsedPrompt.style}, aspect ratio ${aspectRatio}, ${quality} quality`;
        }
    } catch (e) {
        // Not a JSON string, use the original prompt and append quality details
        finalPrompt = `${prompt}, aspect ratio ${aspectRatio}, ${quality} quality, hyperrealistic, sharp focus, highly detailed, professional photography, studio lighting.`;
    }

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: finalPrompt }] },
        config: {
            systemInstruction: IMMUTABLE_CORE_RULES,
            responseModalities: [Modality.IMAGE],
        },
    });

    const imagePart = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);
    if (imagePart?.inlineData) {
        const base64ImageBytes: string = imagePart.inlineData.data;
        const imageUrl = `data:${imagePart.inlineData.mimeType};base64,${base64ImageBytes}`;
        return imageUrl;
    } else {
        throw new Error('Không thể tạo ảnh từ prompt.');
    }
};