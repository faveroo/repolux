<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class SearchRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    protected function prepareForValidation(): void
    {
        $value = $this->input('username');
        if (is_string($value)) {
            $value = trim($value);
            if (preg_match('~\Ahttps://github\.com/([A-Za-z0-9-]{1,39})/?\z~iD', $value, $match)) {
                $value = $match[1];
            } elseif (str_starts_with($value, '@')) {
                $value = substr($value, 1);
            }
            $this->merge(['username' => $value]);
        }
    }

    public function rules(): array
    {
        return [
            'username' => ['required', 'string', 'max:39', 'regex:/\A[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*\z/D'],
        ];
    }

    public function messages(): array
    {
        return [
            'username.required' => 'O nome do usuário é obrigatório',
        ];
    }
}
