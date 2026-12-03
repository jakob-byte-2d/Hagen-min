// Generert fra Supabase-prosjektet (generate_typescript_types). Ikke rediger for hånd;
// generer på nytt når migreringene endres.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      husstander: {
        Row: {
          adresse: string
          id: string
          invitasjonskode: string
          lat: number | null
          lon: number | null
          navn: string
          opprettet_tid: string
        }
        ComputedFields: never
        Insert: {
          adresse?: string
          id?: string
          invitasjonskode: string
          lat?: number | null
          lon?: number | null
          navn: string
          opprettet_tid?: string
        }
        Update: {
          adresse?: string
          id?: string
          invitasjonskode?: string
          lat?: number | null
          lon?: number | null
          navn?: string
          opprettet_tid?: string
        }
        Relationships: []
      }
      kartbilder: {
        Row: {
          endret_av: string | null
          endret_tid: string
          fil_sti: string
          gjennomsiktighet: number
          husstand_id: string
          id: string
          kildetekst: string
          max_lat: number
          max_lon: number
          min_lat: number
          min_lon: number
          rotasjon_grader: number
        }
        ComputedFields: never
        Insert: {
          endret_av?: string | null
          endret_tid?: string
          fil_sti: string
          gjennomsiktighet?: number
          husstand_id: string
          id?: string
          kildetekst?: string
          max_lat: number
          max_lon: number
          min_lat: number
          min_lon: number
          rotasjon_grader?: number
        }
        Update: {
          endret_av?: string | null
          endret_tid?: string
          fil_sti?: string
          gjennomsiktighet?: number
          husstand_id?: string
          id?: string
          kildetekst?: string
          max_lat?: number
          max_lon?: number
          min_lat?: number
          min_lon?: number
          rotasjon_grader?: number
        }
        Relationships: [
          {
            foreignKeyName: "kartbilder_husstand_id_fkey"
            columns: ["husstand_id"]
            isOneToOne: true
            referencedRelation: "husstander"
            referencedColumns: ["id"]
          },
        ]
      }
      medlemmer: {
        Row: {
          bruker_id: string
          husstand_id: string
          opprettet_tid: string
          visningsnavn: string
        }
        ComputedFields: never
        Insert: {
          bruker_id: string
          husstand_id: string
          opprettet_tid?: string
          visningsnavn: string
        }
        Update: {
          bruker_id?: string
          husstand_id?: string
          opprettet_tid?: string
          visningsnavn?: string
        }
        Relationships: [
          {
            foreignKeyName: "medlemmer_husstand_id_fkey"
            columns: ["husstand_id"]
            isOneToOne: false
            referencedRelation: "husstander"
            referencedColumns: ["id"]
          },
        ]
      }
      oppgaver: {
        Row: {
          gjentas: string
          id: string
          mnd_fra: number
          mnd_til: number
          notat: string
          plante_id: string
          rekkefolge: number
          tekst: string
        }
        ComputedFields: never
        Insert: {
          gjentas?: string
          id?: string
          mnd_fra: number
          mnd_til: number
          notat?: string
          plante_id: string
          rekkefolge?: number
          tekst: string
        }
        Update: {
          gjentas?: string
          id?: string
          mnd_fra?: number
          mnd_til?: number
          notat?: string
          plante_id?: string
          rekkefolge?: number
          tekst?: string
        }
        Relationships: [
          {
            foreignKeyName: "oppgaver_plante_id_fkey"
            columns: ["plante_id"]
            isOneToOne: false
            referencedRelation: "planter"
            referencedColumns: ["id"]
          },
        ]
      }
      planter: {
        Row: {
          beskjaering_hvordan: string
          beskjaering_naar: string
          bibliotek_navn: string | null
          endret_av: string | null
          endret_tid: string
          farge: string
          gjodsling: string
          herdighet: string
          husstand_id: string
          id: string
          jord: string
          kilde: string
          latinsk_navn: string
          navn: string
          notater: string
          opprettet_av: string | null
          opprettet_tid: string
          plantedato: string | null
          plassering: string
          sted: string
          sykdommer: string
          vanning: string
          vinterdekking: string
        }
        ComputedFields: never
        Insert: {
          beskjaering_hvordan?: string
          beskjaering_naar?: string
          bibliotek_navn?: string | null
          endret_av?: string | null
          endret_tid?: string
          farge?: string
          gjodsling?: string
          herdighet?: string
          husstand_id: string
          id?: string
          jord?: string
          kilde?: string
          latinsk_navn?: string
          navn: string
          notater?: string
          opprettet_av?: string | null
          opprettet_tid?: string
          plantedato?: string | null
          plassering?: string
          sted?: string
          sykdommer?: string
          vanning?: string
          vinterdekking?: string
        }
        Update: {
          beskjaering_hvordan?: string
          beskjaering_naar?: string
          bibliotek_navn?: string | null
          endret_av?: string | null
          endret_tid?: string
          farge?: string
          gjodsling?: string
          herdighet?: string
          husstand_id?: string
          id?: string
          jord?: string
          kilde?: string
          latinsk_navn?: string
          navn?: string
          notater?: string
          opprettet_av?: string | null
          opprettet_tid?: string
          plantedato?: string | null
          plassering?: string
          sted?: string
          sykdommer?: string
          vanning?: string
          vinterdekking?: string
        }
        Relationships: [
          {
            foreignKeyName: "planter_husstand_id_fkey"
            columns: ["husstand_id"]
            isOneToOne: false
            referencedRelation: "husstander"
            referencedColumns: ["id"]
          },
        ]
      }
      punkter: {
        Row: {
          id: string
          lat: number
          lon: number
          opprettet_tid: string
          plante_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          lat: number
          lon: number
          opprettet_tid?: string
          plante_id: string
        }
        Update: {
          id?: string
          lat?: number
          lon?: number
          opprettet_tid?: string
          plante_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "punkter_plante_id_fkey"
            columns: ["plante_id"]
            isOneToOne: false
            referencedRelation: "planter"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      bli_med: {
        Args: { p_kode: string; p_visningsnavn: string }
        Returns: string
      }
      ny_invitasjonskode: { Args: { p_husstand: string }; Returns: string }
      opprett_husstand: {
        Args: {
          p_adresse: string
          p_lat: number
          p_lon: number
          p_navn: string
          p_visningsnavn: string
        }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never
