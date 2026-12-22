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
        $repository = null;
        if (is_string($value)) {
            $value = trim($value);
            if (preg_match('~\A(?:https://github\.com/)?([A-Za-z0-9-]{1,39})/([A-Za-z0-9_.-]{1,100})/?\z~iD', $value, $match)) {
                // Reject parent/current path segments rather than treating them as repository names.
                if (!in_array($match[2], ['.', '..'], true)) {
                    $value = $match[1];
                    $repository = $match[2];
                }
            } elseif (preg_match('~\Ahttps://github\.com/([A-Za-z0-9-]{1,39})/?\z~iD', $value, $match)) {
                $value = $match[1];
            } elseif (str_starts_with($value, '@')) {
                $value = substr($value, 1);
            }
        }
        // Never trust a separate client-provided routing field.
        $this->merge(['username' => $value, 'repo' => $repository]);
    }

    public function rules(): array
    {
        return [
            'username' => ['required', 'string', 'max:39', 'regex:/\A[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*\z/D'],
            'repo' => ['nullable', 'string', 'max:100', 'regex:/\A[A-Za-z0-9_.-]+\z/D'],
        ];
    }

    public function messages(): array
    {
        return [
            'username.required' => 'O nome do usuário é obrigatório',
        ];
    }
}
