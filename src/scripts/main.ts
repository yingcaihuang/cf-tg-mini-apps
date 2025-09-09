// Telegram Mini App 初始化
declare global {
    interface Window {
        Telegram: {
            WebApp: {
                ready: () => void;
                expand: () => void;
                close: () => void;
                MainButton: {
                    text: string;
                    color: string;
                    textColor: string;
                    isVisible: boolean;
                    isActive: boolean;
                    show: () => void;
                    hide: () => void;
                    enable: () => void;
                    disable: () => void;
                    onClick: (callback: () => void) => void;
                };
                BackButton: {
                    isVisible: boolean;
                    show: () => void;
                    hide: () => void;
                    onClick: (callback: () => void) => void;
                };
                HapticFeedback: {
                    impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
                    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
                    selectionChanged: () => void;
                };
                initData: string;
                initDataUnsafe: {
                    query_id?: string;
                    user?: {
                        id: number;
                        is_bot: boolean;
                        first_name: string;
                        last_name?: string;
                        username?: string;
                        language_code?: string;
                    };
                    receiver?: {
                        id: number;
                        is_bot: boolean;
                        first_name: string;
                        last_name?: string;
                        username?: string;
                        language_code?: string;
                    };
                    chat?: {
                        id: number;
                        type: string;
                        title?: string;
                        username?: string;
                        first_name?: string;
                        last_name?: string;
                    };
                    chat_type?: string;
                    chat_instance?: string;
                    start_param?: string;
                    can_send_after?: number;
                    auth_date: number;
                    hash: string;
                };
            };
        };
    }
}

// 表单数据接口
interface PurchaseIntention {
    name: string;
    phone: string;
    currentPhone: string;
    preferredModel: string;
    budget: string;
    purchaseTime: string;
    features: string[];
    additionalInfo?: string;
    telegramUser?: {
        id: number;
        username?: string;
        firstName: string;
        lastName?: string;
    };
    submittedAt: string;
    ip?: string;
    userAgent?: string;
}

// 应用状态
class App {
    private form!: HTMLFormElement;
    private submitBtn!: HTMLButtonElement;
    private btnText!: HTMLElement;
    private loadingSpinner!: HTMLElement;
    private thanksContainer!: HTMLElement;
    private closeThanksBtn!: HTMLButtonElement;
    private countdownElement!: HTMLElement;
    private tg: any;
    private countdownTimer: number | null = null;

    constructor() {
        this.initializeElements();
        this.initializeTelegram();
        this.bindEvents();
        this.setupFormValidation();
    }

    private initializeElements(): void {
        this.form = document.getElementById('purchaseForm') as HTMLFormElement;
        this.submitBtn = this.form.querySelector('.submit-btn') as HTMLButtonElement;
        this.btnText = this.submitBtn.querySelector('.btn-text') as HTMLElement;
        this.loadingSpinner = this.submitBtn.querySelector('.loading-spinner') as HTMLElement;
        this.thanksContainer = document.getElementById('thanksContainer') as HTMLElement;
        this.closeThanksBtn = document.getElementById('closeThanksBtn') as HTMLButtonElement;
        this.countdownElement = document.getElementById('countdown') as HTMLElement;
    }

    private initializeTelegram(): void {
        if (window.Telegram?.WebApp) {
            this.tg = window.Telegram.WebApp;
            this.tg.ready();
            this.tg.expand();
            
            // 设置主题
            document.body.classList.add('tg-app');
            
            // 初始化触觉反馈
            this.initializeHapticFeedback();
        }
    }

    private initializeHapticFeedback(): void {
        // 为表单交互添加触觉反馈
        const inputs = document.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            input.addEventListener('focus', () => {
                this.tg.HapticFeedback.selectionChanged();
            });
        });

        // 为复选框添加触觉反馈
        const checkboxes = document.querySelectorAll('input[type="checkbox"]');
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', () => {
                this.tg.HapticFeedback.impactOccurred('light');
            });
        });
    }

    private bindEvents(): void {
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
        
        // 实时表单验证
        this.form.addEventListener('input', () => this.validateForm());
        this.form.addEventListener('change', () => this.validateForm());

        // 关闭感谢页面按钮
        this.closeThanksBtn.addEventListener('click', () => this.closeThanks());
    }

    private setupFormValidation(): void {
        // 手机号码验证
        const phoneInput = document.getElementById('phone') as HTMLInputElement;
        phoneInput.addEventListener('input', (e) => {
            const target = e.target as HTMLInputElement;
            target.value = target.value.replace(/[^\d]/g, '');
        });

        // 姓名验证
        const nameInput = document.getElementById('name') as HTMLInputElement;
        nameInput.addEventListener('input', (e) => {
            const target = e.target as HTMLInputElement;
            target.value = target.value.replace(/[^\u4e00-\u9fa5a-zA-Z\s]/g, '');
        });
    }

    private validateForm(): boolean {
        let isValid = true;
        const requiredFields = ['name', 'phone', 'currentPhone', 'preferredModel', 'budget', 'purchaseTime'];
        
        // 清除之前的错误状态
        this.clearErrors();

        // 验证必填字段
        requiredFields.forEach(fieldName => {
            const field = this.form.querySelector(`[name="${fieldName}"]`) as HTMLInputElement;
            if (!field.value.trim()) {
                this.showError(field, '此字段为必填项');
                isValid = false;
            }
        });

        // 验证手机号码格式
        const phoneField = this.form.querySelector('[name="phone"]') as HTMLInputElement;
        if (phoneField.value && !/^1[3-9]\d{9}$/.test(phoneField.value)) {
            this.showError(phoneField, '请输入有效的手机号码');
            isValid = false;
        }

        // 验证至少选择一个功能
        const featureCheckboxes = this.form.querySelectorAll('input[name="features"]:checked');
        if (featureCheckboxes.length === 0) {
            const featuresGroup = this.form.querySelector('.checkbox-group') as HTMLElement;
            this.showError(featuresGroup, '请至少选择一个功能');
            isValid = false;
        }

        return isValid;
    }

    private showError(field: HTMLElement, message: string): void {
        const formGroup = field.closest('.form-group');
        if (formGroup) {
            formGroup.classList.add('error');
            
            // 移除已存在的错误消息
            const existingError = formGroup.querySelector('.error-message');
            if (existingError) {
                existingError.remove();
            }
            
            // 添加新的错误消息
            const errorElement = document.createElement('div');
            errorElement.className = 'error-message';
            errorElement.textContent = message;
            formGroup.appendChild(errorElement);
        }
    }

    private clearErrors(): void {
        const errorGroups = this.form.querySelectorAll('.form-group.error');
        errorGroups.forEach(group => {
            group.classList.remove('error');
            const errorMessage = group.querySelector('.error-message');
            if (errorMessage) {
                errorMessage.remove();
            }
        });
    }

    private async handleSubmit(e: Event): Promise<void> {
        e.preventDefault();

        if (!this.validateForm()) {
            this.tg?.HapticFeedback.notificationOccurred('error');
            return;
        }

        this.setLoading(true);
        this.tg?.HapticFeedback.impactOccurred('medium');

        try {
            const formData = this.collectFormData();
            const response = await this.submitForm(formData);
            
            if (response.success) {
                this.showSuccess();
                this.tg?.HapticFeedback.notificationOccurred('success');
            } else {
                throw new Error(response.message || '提交失败');
            }
        } catch (error) {
            console.error('提交失败:', error);
            this.showError(this.submitBtn, '提交失败，请稍后重试');
            this.tg?.HapticFeedback.notificationOccurred('error');
        } finally {
            this.setLoading(false);
        }
    }

    private collectFormData(): PurchaseIntention {
        const formData = new FormData(this.form);
        const features = Array.from(formData.getAll('features')) as string[];

        return {
            name: formData.get('name') as string,
            phone: formData.get('phone') as string,
            currentPhone: formData.get('currentPhone') as string,
            preferredModel: formData.get('preferredModel') as string,
            budget: formData.get('budget') as string,
            purchaseTime: formData.get('purchaseTime') as string,
            features,
            additionalInfo: formData.get('additionalInfo') as string || undefined,
            telegramUser: this.tg?.initDataUnsafe?.user ? {
                id: this.tg.initDataUnsafe.user.id,
                username: this.tg.initDataUnsafe.user.username,
                firstName: this.tg.initDataUnsafe.user.first_name,
                lastName: this.tg.initDataUnsafe.user.last_name
            } : undefined,
            submittedAt: new Date().toISOString(),
            userAgent: navigator.userAgent
        };
    }

    private async submitForm(data: PurchaseIntention): Promise<{ success: boolean; message?: string }> {
        const response = await fetch('/api/submit-intention', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    }

    private setLoading(loading: boolean): void {
        this.submitBtn.disabled = loading;
        this.btnText.style.display = loading ? 'none' : 'block';
        this.loadingSpinner.style.display = loading ? 'block' : 'none';
    }

    private showSuccess(): void {
        this.form.style.display = 'none';
        this.thanksContainer.style.display = 'flex';
        
        // 开始倒计时
        this.startCountdown();
        
        // 添加触觉反馈
        this.tg?.HapticFeedback.impactOccurred('heavy');
    }

    private startCountdown(): void {
        let countdown = 5;
        this.countdownElement.textContent = countdown.toString();
        
        this.countdownTimer = setInterval(() => {
            countdown--;
            this.countdownElement.textContent = countdown.toString();
            
            if (countdown <= 0) {
                this.closeThanks();
            }
        }, 1000);
    }

    private closeThanks(): void {
        // 清除倒计时
        if (this.countdownTimer) {
            clearInterval(this.countdownTimer);
            this.countdownTimer = null;
        }
        
        // 关闭感谢页面
        this.thanksContainer.style.display = 'none';
        
        // 关闭 Telegram Mini App
        this.tg?.close();
    }
}

// 页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new App();
});

// 导出类型供其他模块使用
export type { PurchaseIntention };
